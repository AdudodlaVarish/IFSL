import { program } from '../../engine/gpu/Shader.js'

export function cube(gl: WebGL2RenderingContext) {
  const p = program(gl, `
    uniform mat4 camera;
    uniform mat3 basis;
    out vec2 uv;
    flat out float light;
    flat out int ghost;
    void main(){
      int face = gl_InstanceID % 6;
      int i = face / 2;
      ghost = gl_InstanceID < 6 ? 1 : 0;
      mat3 b = ghost == 1 ? mat3(1.) : basis;
      vec3 a = b[(i+1)%3], c = b[(i+2)%3];
      uv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
      vec3 pos = b[i]*float(face%2) + a*uv.x + c*uv.y;
      gl_Position = camera*vec4(pos,1.);
      vec3 normal = cross(a,c);
      light = abs(dot(normal,vec3(.25,.6,.75)))/max(length(normal),.000001);
    }`, `
    in vec2 uv;
    flat in float light;
    flat in int ghost;
    out vec4 color;
    void main(){
      vec2 fw = max(fwidth(uv),vec2(.000001));
      vec2 d = min(uv,1.-uv)/fw;
      float edge = min(d.x,d.y);
      if(ghost==1){
        float dash = fract((d.x<d.y ? uv.y : uv.x)*16.);
        color = vec4(.81,.89,1.,.40*(1.-smoothstep(.1,1.,edge))*step(.5,dash));
      } else {
        vec2 lines = abs(fract(uv*5.+.5)-.5)/(fw*5.);
        float mesh = 1.-smoothstep(.0,.85,min(lines.x,lines.y));
        float rim = 1.-smoothstep(.25,1.7,edge);
        vec3 tint = mix(vec3(.04,.55,.84),vec3(.36,.84,.95),light);
        color = vec4(mix(tint,vec3(.6,.94,1.),rim),
          .09+.14*light+.06*uv.y+.12*mesh+.54*rim);
      }
    }`)
  const cam = gl.getUniformLocation(p,'camera')
  const basis = gl.getUniformLocation(p,'basis')
  return (matrix: Float32Array, columns: Float32Array) => {
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
    gl.useProgram(p)
    gl.uniformMatrix4fv(cam,false,matrix)
    gl.uniformMatrix3fv(basis,false,columns)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,12)
    gl.disable(gl.BLEND)
  }
}
