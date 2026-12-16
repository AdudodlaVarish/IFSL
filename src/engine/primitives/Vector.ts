import { program } from '../gpu/Shader.js'

// A tight screen-space quad per shaft and tip keeps widths stable while zooming.
export function vectors(gl: WebGL2RenderingContext) {
  const p = program(gl, `
    uniform mat4 camera;
    uniform mat3 basis;
    uniform vec2 size;
    out vec2 screen;
    out vec2 local;
    flat out float extent;
    flat out vec3 tint;
    flat out int axis;
    void main() {
      int i = gl_InstanceID % 3;
      axis = gl_InstanceID < 3 ? 1 : 0;
      vec3 direction = axis == 1 ? mat3(1.)[i] : basis[i];
      vec2 v = (camera * vec4(direction,0.)).xy * size * .5;
      vec2 start = camera[3].xy * size * .5;
      if (axis == 1) {
        v = normalize(v + vec2(1e-8)) * length(size) * 2.;
        start -= v;
        v *= 2.;
      }
      extent = max(.001,length(v));
      vec2 dir = v / extent;
      local = vec2((gl_VertexID & 1) == 0 ? -2. : extent + 2.,
                   (gl_VertexID & 2) == 0 ? -10. : 10.);
      vec2 pt = start + mat2(dir,vec2(-dir.y,dir.x))*local;
      screen = pt*2./size;
      gl_Position = vec4(screen,0.,1.);
      tint = (i == 0 ? vec3(92,214,242) : i == 1 ? vec3(255,120,145) : vec3(255,209,102))/255.;
    }`, `
    in vec2 screen;
    in vec2 local;
    flat in float extent;
    flat in vec3 tint;
    flat in int axis;
    out vec4 color;
    void main() {
      float y = abs(local.y);
      if (axis == 1) {
        color = vec4(vec3(220,230,242)/255., .52*(1.-smoothstep(.1,1.,y))*(1.-smoothstep(.45,1.15,length(screen))));
        return;
      }
      float tip = min(20.,extent*.38);
      float x = extent-local.x;
      float shaft = max(y-2.,max(-local.x,tip-1.-x));
      float head = max(x-tip,y-.41*x);
      float alpha = (1.-smoothstep(-.65,.65,min(shaft,head))) * smoothstep(0.,4.,extent);
      color = vec4(tint + .09*exp(-y*y),alpha);
    }`)
  const cam = gl.getUniformLocation(p,'camera')
  const size = gl.getUniformLocation(p,'size')
  const basis = gl.getUniformLocation(p,'basis')
  const identity = new Float32Array([1,0,0, 0,1,0, 0,0,1])
  return (matrix: Float32Array, w: number, h: number, columns = identity) => {
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    gl.useProgram(p)
    gl.uniformMatrix4fv(cam,false,matrix)
    gl.uniformMatrix3fv(basis,false,columns)
    gl.uniform2f(size,w,h)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,6)
    gl.disable(gl.BLEND)
  }
}

