#!/bin/sh
# ./build.sh          fold the scripts and shaders into assets/studio.js, then rebuild the page
# ./build.sh model    rebuild the 3D ute first (about 4 minutes): needs gcc and pip install numpy meshoptimizer mapbox_earcut
# ./build.sh pictures render the stand-in pictures and the share picture again: needs Google Chrome, playwright and pillow
set -e
cd "$(dirname "$0")"; mkdir -p build
if [ "$1" = model ]; then
  gcc -O3 -march=native -fopenmp -shared -fPIC -o build/parts.so model/parts.c -lm
  gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC -o build/bake.so model/bake.c -lm
  python3 model/normalmap.py; python3 model/linemap.py; python3 model/finish.py; python3 model/export.py
fi
python3 make/bundle.py
(cd ../.. && python3 build.py)
if [ "$1" = pictures ]; then python3 make/stills.py; python3 make/share.py; (cd ../.. && python3 build.py); fi
