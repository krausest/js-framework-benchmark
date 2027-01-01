# Gets the latest build.zip, which is updated by .github/workflows/build.yml after each change on master
set -e
git pull
gh release download build-current --repo krausest/js-framework-benchmark --pattern build.zip --clobber
unzip -o build.zip
ls -l build.zip
npm start
