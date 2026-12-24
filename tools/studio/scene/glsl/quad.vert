#version 300 es
precision highp float;
layout(location=0) in vec2 aQ;
out vec2 vU;
void main() { vU = aQ * .5 + .5; gl_Position = vec4(aQ, 0., 1.); }
