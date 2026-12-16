import { program } from '../gpu/Shader.js'

export function grid(gl: WebGL2RenderingContext) {
  const p = program(gl, `
    uniform mat4 camera;
    out vec2 screen;
    out vec3 origin;
    out vec3 ray;
    void main() {
      vec2 xy = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
      screen = xy;
      gl_Position = vec4(xy, 0., 1.);
      mat4 inv = inverse(camera);
      origin = (inv * gl_Position).xyz;
      ray = inv[2].xyz;
    }`, `
    in vec2 screen;
    in vec3 origin;
    in vec3 ray;
    out vec4 color;
    void main() {
      float angle = abs(ray.z) / length(ray);
      vec2 pos = origin.xy - ray.xy * origin.z / (abs(ray.z)<0.001 ? 0.001 : ray.z);
      vec2 dx = max(fwidth(pos), vec2(0.00001));
      vec2 d = abs(fract(pos + 0.5) - 0.5) / dx;
      vec2 lines = (1. - smoothstep(vec2(0.), vec2(1.15), d))
                   * (1. - smoothstep(vec2(.05), vec2(.25), dx));
      float fade = exp(-0.012 * dot(pos,pos)) * smoothstep(.01,.16,angle);
      fade *= 1.-.88*smoothstep(.55,1.25,length(screen));
      color = vec4(mix(vec3(11,19,32), vec3(37,52,71), max(lines.x,lines.y)*fade)/255.,1.);
    }`)
  const camera = gl.getUniformLocation(p, 'camera')
  return (matrix: Float32Array) => {
    gl.useProgram(p)
    gl.uniformMatrix4fv(camera, false, matrix)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

