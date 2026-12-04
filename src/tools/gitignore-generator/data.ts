// .gitignore templates written for this site. Loaded with import() by the tool.
export interface Template { id: string; name: string; group: string; body: string }

const t = (id: string, name: string, group: string, body: string): Template => ({ id, name, group, body: body.trim() });

const templates: Template[] = [
  // Languages and runtimes
  t('node', 'Node.js', 'Languages', `
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
.npm/
.yarn/cache/
.yarn/install-state.gz
.pnp.*
*.tsbuildinfo
coverage/
.eslintcache
dist/
build/`),
  t('deno', 'Deno', 'Languages', `
.deno/
deno.lock.bak
coverage/`),
  t('bun', 'Bun', 'Languages', `
node_modules/
.bun/
*.bun-build`),
  t('python', 'Python', 'Languages', `
__pycache__/
*.py[cod]
*.so
.venv/
venv/
env/
.python-version
*.egg-info/
.eggs/
build/
dist/
.pytest_cache/
.mypy_cache/
.ruff_cache/
.tox/
.coverage
htmlcov/
pip-wheel-metadata/`),
  t('jupyter', 'Jupyter', 'Languages', `
.ipynb_checkpoints/
*/.ipynb_checkpoints/*
profile_default/
ipython_config.py`),
  t('java', 'Java', 'Languages', `
*.class
*.jar
*.war
*.ear
hs_err_pid*
replay_pid*
*.log`),
  t('gradle', 'Gradle / Kotlin', 'Languages', `
.gradle/
build/
!gradle/wrapper/gradle-wrapper.jar
.kotlin/
*.kotlin_module
local.properties`),
  t('maven', 'Maven', 'Languages', `
target/
pom.xml.tag
pom.xml.releaseBackup
pom.xml.versionsBackup
release.properties
.mvn/wrapper/maven-wrapper.jar`),
  t('go', 'Go', 'Languages', `
*.exe
*.exe~
*.test
*.out
go.work
go.work.sum
vendor/
bin/`),
  t('rust', 'Rust', 'Languages', `
target/
**/*.rs.bk
*.pdb`),
  t('c', 'C / C++', 'Languages', `
*.o
*.obj
*.a
*.lib
*.so
*.so.*
*.dylib
*.dll
*.exe
*.out
*.d
build/
cmake-build-*/
CMakeFiles/
CMakeCache.txt
compile_commands.json`),
  t('dotnet', 'C# / .NET', 'Languages', `
bin/
obj/
*.user
*.suo
*.userprefs
.vs/
*.nupkg
TestResults/
project.lock.json
artifacts/`),
  t('ruby', 'Ruby / Rails', 'Languages', `
*.gem
.bundle/
vendor/bundle/
log/*
tmp/*
!log/.keep
!tmp/.keep
storage/*
public/assets/
coverage/
.byebug_history
config/master.key`),
  t('php', 'PHP / Composer', 'Languages', `
vendor/
composer.phar
.phpunit.result.cache
.php-cs-fixer.cache`),
  t('laravel', 'Laravel', 'Frameworks', `
vendor/
node_modules/
public/hot
public/storage
storage/*.key
.env
.env.backup
.phpunit.result.cache
Homestead.yaml
npm-debug.log`),
  t('elixir', 'Elixir', 'Languages', `
_build/
deps/
cover/
doc/
erl_crash.dump
*.ez`),
  t('haskell', 'Haskell', 'Languages', `
dist/
dist-newstyle/
.stack-work/
*.hi
*.o
cabal.project.local`),
  t('scala', 'Scala / sbt', 'Languages', `
target/
project/target/
project/project/
.bsp/
.bloop/
.metals/`),
  t('r', 'R', 'Languages', `
.Rhistory
.RData
.Rproj.user/
.Ruserdata
*.Rproj.user`),
  t('dart', 'Dart / Flutter', 'Mobile', `
.dart_tool/
.packages
build/
.flutter-plugins
.flutter-plugins-dependencies
.pub-cache/
.pub/
*.iml`),
  t('swift', 'Swift / Xcode', 'Mobile', `
xcuserdata/
DerivedData/
*.xcscmblueprint
*.xccheckout
.build/
Pods/
Carthage/Build/
*.ipa
*.dSYM.zip
*.dSYM`),
  t('android', 'Android', 'Mobile', `
*.apk
*.aab
*.ap_
.gradle/
build/
local.properties
captures/
.externalNativeBuild/
.cxx/
*.keystore
!debug.keystore`),
  t('reactnative', 'React Native / Expo', 'Mobile', `
node_modules/
.expo/
dist/
web-build/
ios/Pods/
android/.gradle/
*.jks
*.p8
*.p12
*.mobileprovision
metro-health-check*`),
  t('zig', 'Zig', 'Languages', `
.zig-cache/
zig-cache/
zig-out/`),
  t('latex', 'LaTeX', 'Languages', `
*.aux
*.bbl
*.blg
*.fdb_latexmk
*.fls
*.log
*.out
*.synctex.gz
*.toc
*.lof
*.lot`),

  // Web frameworks and tools
  t('next', 'Next.js', 'Frameworks', `
.next/
out/
next-env.d.ts
.vercel/`),
  t('nuxt', 'Nuxt', 'Frameworks', `
.nuxt/
.output/
.data/
.nitro/
.cache/`),
  t('astro', 'Astro', 'Frameworks', `
dist/
.astro/`),
  t('sveltekit', 'SvelteKit', 'Frameworks', `
.svelte-kit/
build/
.vercel/
.netlify/`),
  t('vite', 'Vite', 'Frameworks', `
dist/
dist-ssr/
*.local
.vite/`),
  t('angular', 'Angular', 'Frameworks', `
dist/
.angular/
/tmp
/out-tsc`),
  t('django', 'Django', 'Frameworks', `
*.log
local_settings.py
db.sqlite3
db.sqlite3-journal
media/
staticfiles/`),
  t('hugo', 'Hugo', 'Frameworks', `
public/
resources/_gen/
.hugo_build.lock`),
  t('jekyll', 'Jekyll', 'Frameworks', `
_site/
.sass-cache/
.jekyll-cache/
.jekyll-metadata`),
  t('unity', 'Unity', 'Frameworks', `
[Ll]ibrary/
[Tt]emp/
[Oo]bj/
[Bb]uild/
[Bb]uilds/
[Ll]ogs/
[Uu]ser[Ss]ettings/
*.csproj
*.sln
*.pidb
*.booproj
*.apk
*.unitypackage`),
  t('godot', 'Godot', 'Frameworks', `
.godot/
.import/
export.cfg
export_presets.cfg
*.translation`),

  // DevOps
  t('terraform', 'Terraform', 'DevOps', `
.terraform/
*.tfstate
*.tfstate.*
crash.log
crash.*.log
*.tfvars
*.tfvars.json
override.tf
override.tf.json
*_override.tf
.terraformrc
terraform.rc`),
  t('docker', 'Docker', 'DevOps', `
.docker/
docker-compose.override.yml
*.tar`),
  t('serverless', 'Serverless', 'DevOps', `
.serverless/
.aws-sam/
cdk.out/`),
  t('env', 'Secrets and .env files', 'DevOps', `
.env
.env.*
!.env.example
*.pem
*.key
secrets.json`),
  t('logs', 'Logs and temp files', 'DevOps', `
logs/
*.log
tmp/
temp/
*.tmp
*.bak
*.swp`),

  // Operating systems
  t('macos', 'macOS', 'OS', `
.DS_Store
.AppleDouble
.LSOverride
._*
.Spotlight-V100
.Trashes
.fseventsd`),
  t('windows', 'Windows', 'OS', `
Thumbs.db
ehthumbs.db
Desktop.ini
$RECYCLE.BIN/
*.lnk
*.stackdump`),
  t('linux', 'Linux', 'OS', `
*~
.fuse_hidden*
.directory
.Trash-*
.nfs*`),

  // Editors
  t('vscode', 'VS Code', 'Editors', `
.vscode/*
!.vscode/settings.json
!.vscode/tasks.json
!.vscode/launch.json
!.vscode/extensions.json
*.code-workspace
.history/`),
  t('jetbrains', 'JetBrains IDEs', 'Editors', `
.idea/
*.iml
*.ipr
*.iws
out/`),
  t('vim', 'Vim', 'Editors', `
[._]*.s[a-v][a-z]
[._]*.sw[a-p]
Session.vim
.netrwhist
tags`),
  t('emacs', 'Emacs', 'Editors', `
*~
\\#*\\#
.\\#*
auto-save-list/
.projectile
.dir-locals-2.el`),
  t('sublime', 'Sublime Text', 'Editors', `
*.sublime-workspace
*.tmlanguage.cache
*.tmPreferences.cache
sftp-config.json`),
];

export default templates;
