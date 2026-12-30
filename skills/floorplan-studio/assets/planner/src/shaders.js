// One place for every change to three's built-in shading. Imported before any material exists.
//  1. diffuse light comes from a baked probe volume per room (no leaking through walls)
//  2. ceiling lights are room-bound, with one soft contact-hardening shadow map per room
//  3. reflections are box-projected to the room, floors use a live planar mirror blurred by roughness
//  4. cloth, leaves and lampshades let light through (thin subsurface scattering)
import * as THREE from 'three';
import { ROOM_IDS } from './plan.js';
export const MAX_ROOMS = ROOM_IDS.length, MAX_LIGHTS = MAX_ROOMS > 8 ? 112 : 64, ROWS = Math.ceil(MAX_ROOMS / 4); // one shadow tile per room, four to a row
export const U = {
  uGI: { value: null }, uGIOn: { value: 0 }, uGIDim: { value: new THREE.Vector3(1, 1, 1) },
  uGIMin: { value: Array.from({ length: MAX_ROOMS }, () => new THREE.Vector3()) },
  uGIMax: { value: Array.from({ length: MAX_ROOMS }, () => new THREE.Vector3()) },
  uGIRes: { value: Array.from({ length: MAX_ROOMS }, () => new THREE.Vector4(1, 1, 1, 0)) }, // xyz probes, w atlas x offset
  uRLPos: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, 0, 0, -1)) }, // w room
  uRLCol: { value: Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4()) },            // w cone sharpness
  uRLRange: { value: Array.from({ length: MAX_ROOMS }, () => new THREE.Vector2()) },           // first, last
  uRSMap: { value: null }, uRSOrg: { value: Array.from({ length: MAX_ROOMS }, () => new THREE.Vector4()) }, // light xyz, softness
  uRSExt: { value: Array.from({ length: MAX_ROOMS }, () => new THREE.Vector2(1, 1)) },
  uMirror: { value: null }, uMirrorMat: { value: new THREE.Matrix4() }, uMirrorOn: { value: 0 },
  uJit: { value: new THREE.Vector2() }, uTime: { value: 0 }, uOutdoor: { value: new THREE.Color(1, 1, 1) }, uGIScale: { value: 1 },
  uNoise: { value: null },
};
const C = THREE.ShaderChunk;
const rep = (chunk, a, b) => { if (!C[chunk].includes(a)) console.warn('shader chunk changed:', chunk, a.slice(0, 50)); C[chunk] = C[chunk].replace(a, b); };

C.common += '\nuniform vec2 uJit;\n';
C.envmap_physical_pars_fragment = '#if defined( PLANNER_BOX ) && defined( USE_ENVMAP )\nuniform vec3 uBoxMin, uBoxMax, uBoxPos;\n#endif\n' + C.envmap_physical_pars_fragment;
C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replaceAll('interleavedGradientNoise( gl_FragCoord.xy )', 'interleavedGradientNoise( gl_FragCoord.xy + uJit )');

C.lightprobes_pars_fragment += /* glsl */`
#ifdef PLANNER
uniform highp sampler3D uGI; uniform float uGIOn, uGIScale; uniform vec3 uGIDim, uGIMin[${MAX_ROOMS}], uGIMax[${MAX_ROOMS}]; uniform vec4 uGIRes[${MAX_ROOMS}];
uniform vec4 uRLPos[${MAX_LIGHTS}], uRLCol[${MAX_LIGHTS}], uRSOrg[${MAX_ROOMS}]; uniform vec2 uRLRange[${MAX_ROOMS}], uRSExt[${MAX_ROOMS}];
uniform highp sampler2D uRSMap; uniform vec3 uOutdoor; uniform float uTime;
vec3 plannerWorld( vec3 p ) { return ( ( vec4( p, 1. ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz; }
int plannerRoom( vec3 p, vec3 n ) {
  vec3 q = p + n * .12;
  for ( int i = 0; i < ${MAX_ROOMS}; i ++ ) if ( all( greaterThan( q, uGIMin[ i ] - vec3( .12, .1, .12 ) ) ) && all( lessThan( q, uGIMax[ i ] + vec3( .12, .1, .12 ) ) ) ) return i;
  for ( int i = 0; i < ${MAX_ROOMS}; i ++ ) if ( all( greaterThan( q, uGIMin[ i ] - vec3( .2 ) ) ) && all( lessThan( q, uGIMax[ i ] + vec3( .2 ) ) ) ) return i;
  return - 1;
}
vec3 plannerGI( int r, vec3 p, vec3 n ) {
  vec3 res = uGIRes[ r ].xyz, lo = uGIMin[ r ], span = uGIMax[ r ] - lo;
  vec3 q = p + n * min( span / res * .5, vec3( .3 ) );
  vec3 t = clamp( ( q - lo ) / span, .5 / res, 1. - .5 / res );
  vec2 xy = vec2( ( uGIRes[ r ].w + t.x * res.x ) / uGIDim.x, t.y * res.y / uGIDim.y );
  float pad = res.z + 2., b = t.z * res.z + 1., D = uGIDim.z;
  vec4 s0 = texture( uGI, vec3( xy, b / D ) ), s1 = texture( uGI, vec3( xy, ( b + pad ) / D ) ), s2 = texture( uGI, vec3( xy, ( b + 2. * pad ) / D ) ),
       s3 = texture( uGI, vec3( xy, ( b + 3. * pad ) / D ) ), s4 = texture( uGI, vec3( xy, ( b + 4. * pad ) / D ) ), s5 = texture( uGI, vec3( xy, ( b + 5. * pad ) / D ) ), s6 = texture( uGI, vec3( xy, ( b + 6. * pad ) / D ) );
  vec3 c0 = s0.xyz, c1 = vec3( s0.w, s1.xy ), c2 = vec3( s1.zw, s2.x ), c3 = s2.yzw, c4 = s3.xyz, c5 = vec3( s3.w, s4.xy ), c6 = vec3( s4.zw, s5.x ), c7 = s5.yzw, c8 = s6.xyz;
  vec3 e = c0 * .886227 + ( c1 * n.y + c2 * n.z + c3 * n.x ) * 1.023328
    + ( c4 * n.x * n.y + c5 * n.y * n.z + c7 * n.x * n.z ) * .858086 * .75 + ( c6 * ( .743125 * n.z * n.z - .247708 ) + c8 * .429043 * ( n.x * n.x - n.y * n.y ) ) * .75;
  return max( e, c0 * .08 );
}
float plannerIgn( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }
// percentage-closer soft shadow, looking down from the middle of the room's lights
float plannerShadow( int r, vec3 p, vec3 n ) {
  vec3 o = uRSOrg[ r ].xyz; vec3 d = p + n * .025 - o; float h = - d.y; if ( h < .12 ) return 1.;
  vec2 uv = d.xz / h / uRSExt[ r ]; float edge = smoothstep( 1., .86, max( abs( uv.x ), abs( uv.y ) ) ); if ( edge <= 0. ) return 1.;
  vec2 cell = vec2( float( r - ( r / 4 ) * 4 ), float( r / 4 ) ), sc = vec2( .25, ${(1 / ROWS).toFixed(6)} );
  vec2 lo = cell * sc + sc * .004, hi = ( cell + 1. ) * sc - sc * .004, c = ( cell + uv * .5 + .5 ) * sc;
  float phi = plannerIgn( gl_FragCoord.xy + uJit ) * 6.2831853, size = uRSOrg[ r ].w, blk = 0., cnt = 0.;
  vec2 sp = size / h / uRSExt[ r ] * .5 * sc;
  for ( int i = 0; i < 8; i ++ ) { float a = float( i ) * 2.4 + phi, q = sqrt( ( float( i ) + .5 ) / 8. ); float z = textureLod( uRSMap, clamp( c + vec2( cos( a ), sin( a ) ) * q * sp * .55, lo, hi ), 0. ).r; if ( z < h - .02 ) { blk += z; cnt ++; } }
  if ( cnt < .5 ) return 1.; blk /= cnt;
  float w = clamp( ( h - blk ) / blk, .02, .75 ), s = 0.;
  for ( int i = 0; i < 14; i ++ ) { float a = float( i ) * 2.4 + phi, q = sqrt( ( float( i ) + .5 ) / 14. ); s += step( h - .02 - q * w * .05, textureLod( uRSMap, clamp( c + vec2( cos( a ), sin( a ) ) * q * sp * w, lo, hi ), 0. ).r ); }
  return mix( 1., s / 14., edge );
}
#endif
#ifdef PLANNER_MIRROR
uniform sampler2D uMirror; uniform mat4 uMirrorMat; uniform float uMirrorOn, uMirrorBlur;
#endif
#ifdef PLANNER_SSS
uniform vec3 uSSS; uniform float uSSSPow;
#endif
`;

// sun: add light leaking through thin material
rep('lights_fragment_begin', 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]', `
  #ifdef PLANNER_SSS
    vec3 sssSun = directLight.color * getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, 1., directionalLightShadow.shadowBias - .0012, 3., vDirectionalShadowCoord[ i ] );
    float sssWrap = pow( saturate( dot( geometryViewDir, - normalize( directLight.direction + geometryNormal * .35 ) ) ), uSSSPow ) * .6 + saturate( - dot( geometryNormal, directLight.direction ) ) * .55;
    reflectedLight.directDiffuse += sssSun * sssWrap * uSSS * material.diffuseColor;
  #endif
  directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]`);

rep('lights_fragment_begin', '#if defined( RE_IndirectDiffuse )', `
#ifdef PLANNER
  vec3 fW = plannerWorld( geometryPosition ), fN = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
  vec3 fG = normalize( cross( dFdx( fW ), dFdy( fW ) ) ); fG *= sign( dot( fG, cameraPosition - fW ) );
  int fR = plannerRoom( fW, fG );
  #ifdef PLANNER_ROOMFIX
    if ( fR < 0 ) fR = PLANNER_ROOMFIX;
  #endif
  if ( fR >= 0 ) {
    float fS = plannerShadow( fR, fW, fG ); int fA = int( uRLRange[ fR ].x ), fB = int( uRLRange[ fR ].y );
    for ( int i = fA; i < fB; i ++ ) {
      vec3 L = uRLPos[ i ].xyz - fW; float d2 = dot( L, L ); L /= sqrt( d2 );
      float cone = uRLCol[ i ].w; float down = max( L.y, 0. ); float sp = cone > 1.5 ? smoothstep( .55, .9, down ) : ( cone > .5 ? 1. : .25 + .75 * down );
      directLight.direction = normalize( ( viewMatrix * vec4( L, 0. ) ).xyz ); directLight.color = uRLCol[ i ].rgb * sp / ( d2 + .06 ) * fS; directLight.visible = true;
      RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
      #ifdef PLANNER_SSS
        reflectedLight.directDiffuse += directLight.color * saturate( - dot( geometryNormal, directLight.direction ) ) * uSSS * material.diffuseColor * .32;
      #endif
    }
  }
#endif
#if defined( RE_IndirectDiffuse )`);
rep('lights_fragment_begin', 'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', `
  vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
  #ifdef PLANNER
    if ( fR >= 0 ) { irradiance += plannerGI( fR, fW, fN ) * uGIOn * uGIScale;
      #ifdef PLANNER_SSS
        irradiance += plannerGI( fR, fW, - fN ) * uGIOn * uSSS * .55;
      #endif
    } else irradiance += uOutdoor * ( .62 + .38 * fN.y );
  #endif`);

rep('lights_fragment_maps', 'iblIrradiance += getIBLIrradiance( geometryNormal );', `
  #ifndef PLANNER
    iblIrradiance += getIBLIrradiance( geometryNormal );
  #endif`);
rep('lights_fragment_maps', 'radiance += iblRadiance;', `
  #ifdef PLANNER_MIRROR
    vec4 mc = uMirrorMat * vec4( plannerWorld( geometryPosition ), 1. ); vec3 mn = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
    vec2 muv = mc.xy / mc.w + mn.xz * .05; float ml = sqrt( material.roughness ) * uMirrorBlur;
    vec2 px = exp2( ml ) / vec2( textureSize( uMirror, 0 ) ) * .6; float ma = plannerIgn( gl_FragCoord.xy + uJit ) * 6.28;
    vec2 m1 = vec2( cos( ma ), sin( ma ) ) * px, m2 = vec2( - m1.y, m1.x );
    vec3 mr = ( textureLod( uMirror, muv + m1, ml ).rgb + textureLod( uMirror, muv - m1, ml ).rgb + textureLod( uMirror, muv + m2, ml ).rgb + textureLod( uMirror, muv - m2, ml ).rgb ) * .25;
    iblRadiance = mix( iblRadiance, mr, uMirrorOn );
  #endif
  radiance += iblRadiance;`);
rep('envmap_physical_pars_fragment', 'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );', `
  reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
  #ifdef PLANNER_BOX
    vec3 bp = ( ( vec4( - vViewPosition, 1. ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
    vec3 b1 = ( uBoxMax - bp ) / reflectVec, b2 = ( uBoxMin - bp ) / reflectVec, bm = max( b1, b2 );
    reflectVec = normalize( bp + reflectVec * max( min( min( bm.x, bm.y ), bm.z ), .01 ) - uBoxPos );
  #endif`);

let vid = 0;
/** Adds the room lighting to a material. opts: room, mirror (blur), sss (colour), sssPow, vertex(shader), fragment(shader), uniforms */
export function patch(m, opts = {}) {
  m.userData.planner = opts; m.defines = { ...(m.defines || {}), PLANNER: 1 };
  if (opts.room !== undefined) { m.defines.PLANNER_BOX = 1; }
  if (opts.mirror) m.defines.PLANNER_MIRROR = 1;
  if (opts.sss) m.defines.PLANNER_SSS = 1;
  const extra = { ...opts.uniforms };
  if (opts.box) Object.assign(extra, opts.box);
  if (opts.mirror) extra.uMirrorBlur = { value: opts.mirror };
  if (opts.sss) { extra.uSSS = { value: new THREE.Color(opts.sss) }; extra.uSSSPow = { value: opts.sssPow ?? 4 }; }
  m.userData.u = extra;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, extra); opts.vertex && opts.vertex(s); opts.fragment && opts.fragment(s); };
  const key = opts.key || (opts.vertex || opts.fragment ? 'x' + vid++ : 'std');
  m.customProgramCacheKey = () => key;
  return m;
}
