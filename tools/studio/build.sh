#!/bin/sh
# ./build.sh          take every picture on the site again, then rebuild the page (needs Google Chrome, playwright and pillow)
# ./build.sh model    rebuild the 3D ute first (about 4 minutes): needs gcc and pip install numpy meshoptimizer mapbox_earcut
set -e
cd "$(dirname "$0")"; mkdir -p build
if [ "$1" = model ]; then
  gcc -O3 -march=native -fopenmp -shared -fPIC -o build/parts.so model/parts.c -lm
  gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC -o build/bake.so model/bake.c -lm
  python3 model/normalmap.py; python3 model/linemap.py; python3 model/finish.py; python3 model/export.py
fi
python3 make/pictures.py
cd ../.. && python3 build.py
