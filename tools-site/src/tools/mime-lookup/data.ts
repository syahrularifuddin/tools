// File extensions and their media (MIME) types, compiled for this site from the IANA registry and
// common server defaults. One line per type: "ext[,ext…] type description". Loaded with import().
import type { RefItem } from '../http-status/ref';

const raw = `
aac audio/aac AAC audio
ac3 audio/ac3 Dolby Digital audio
aif,aiff,aifc audio/aiff AIFF audio
amr audio/amr AMR speech audio
au,snd audio/basic Sun/NeXT audio
flac audio/flac FLAC lossless audio
m4a audio/mp4 MPEG-4 audio
mid,midi audio/midi MIDI sequence
mka audio/x-matroska Matroska audio
mp3 audio/mpeg MP3 audio
oga,ogg audio/ogg Ogg audio (Vorbis)
opus audio/opus Opus audio
wav audio/wav WAV audio
weba audio/webm WebM audio
wma audio/x-ms-wma Windows Media audio
m3u audio/x-mpegurl M3U playlist
pls audio/x-scpls PLS playlist
caf audio/x-caf Core Audio file
avif image/avif AVIF image
bmp image/bmp Bitmap image
gif image/gif GIF image
heic image/heic HEIC image (HEVC)
heif image/heif HEIF image
ico image/vnd.microsoft.icon Icon (favicon)
cur image/x-icon Windows cursor
jpg,jpeg,jpe,jfif image/jpeg JPEG image
jxl image/jxl JPEG XL image
jp2 image/jp2 JPEG 2000 image
png image/png PNG image
apng image/apng Animated PNG
svg,svgz image/svg+xml SVG vector image
tif,tiff image/tiff TIFF image
webp image/webp WebP image
psd image/vnd.adobe.photoshop Photoshop document
dng image/x-adobe-dng Adobe DNG raw photo
cr2 image/x-canon-cr2 Canon raw photo
nef image/x-nikon-nef Nikon raw photo
arw image/x-sony-arw Sony raw photo
xcf image/x-xcf GIMP image
tga image/x-tga Targa image
dds image/vnd.ms-dds DirectDraw surface texture
exr image/x-exr OpenEXR HDR image
hdr image/vnd.radiance Radiance HDR image
djvu,djv image/vnd.djvu DjVu document
3gp video/3gpp 3GPP video
3g2 video/3gpp2 3GPP2 video
avi video/x-msvideo AVI video
flv video/x-flv Flash video
m4v video/x-m4v iTunes video
mkv video/x-matroska Matroska video
mov,qt video/quicktime QuickTime video
mp4,mp4v video/mp4 MPEG-4 video
mpeg,mpg,mpe video/mpeg MPEG video
ogv video/ogg Ogg video
ts,m2ts video/mp2t MPEG transport stream
ts,mts,cts application/typescript TypeScript source (often served as text/javascript)
webm video/webm WebM video
wmv video/x-ms-wmv Windows Media video
m3u8 application/vnd.apple.mpegurl HLS playlist
mpd application/dash+xml MPEG-DASH manifest
css text/css CSS stylesheet
csv text/csv Comma-separated values
htm,html text/html HTML document
shtml text/html Server-side include HTML
ics,ifb text/calendar iCalendar event
js,cjs text/javascript JavaScript
mjs text/javascript JavaScript module
md,markdown text/markdown Markdown
txt,text,log,conf,ini text/plain Plain text
tsv text/tab-separated-values Tab-separated values
vcf,vcard text/vcard vCard contact
vtt text/vtt WebVTT subtitles
srt application/x-subrip SubRip subtitles
ass,ssa text/x-ssa SubStation Alpha subtitles
rtf application/rtf Rich Text Format
rtx text/richtext Rich text (enriched)
sgml,sgm text/sgml SGML document
xml application/xml XML document
xsl,xslt application/xslt+xml XSLT stylesheet
dtd application/xml-dtd XML DTD
yaml,yml application/yaml YAML
toml application/toml TOML config
json application/json JSON
jsonld application/ld+json JSON-LD linked data
geojson application/geo+json GeoJSON
map application/json Source map (JSON)
webmanifest application/manifest+json Web app manifest
ndjson,jsonl application/x-ndjson Newline-delimited JSON
jsx text/jsx JSX source
tsx text/tsx TSX source
coffee text/coffeescript CoffeeScript
vue text/x-vue Vue single-file component
svelte text/x-svelte Svelte component
astro text/x-astro Astro component
c,h text/x-c C source
cpp,cc,cxx,hpp,hh text/x-c++ C++ source
cs text/x-csharp C# source
go text/x-go Go source
java text/x-java-source Java source
kt,kts text/x-kotlin Kotlin source
py text/x-python Python source
pyc application/x-python-code Python bytecode
rb text/x-ruby Ruby source
rs text/x-rust Rust source
swift text/x-swift Swift source
php application/x-httpd-php PHP source
pl,pm text/x-perl Perl source
lua text/x-lua Lua source
r text/x-r R source
dart application/vnd.dart Dart source
scala text/x-scala Scala source
sh,bash application/x-sh Shell script
zsh text/x-shellscript Zsh script
ps1 text/x-powershell PowerShell script
bat,cmd application/x-bat Windows batch file
sql application/sql SQL script
graphql,gql application/graphql GraphQL query
proto text/x-protobuf Protocol Buffers schema
diff,patch text/x-diff Diff / patch
asm,s text/x-asm Assembly source
tex,latex application/x-tex TeX / LaTeX source
bib text/x-bibtex BibTeX bibliography
csr application/pkcs10 Certificate signing request
gradle text/x-gradle Gradle build script
dockerfile text/x-dockerfile Dockerfile
env text/plain Environment variables file
pdf application/pdf PDF document
doc,dot application/msword Word 97–2003 document
docx application/vnd.openxmlformats-officedocument.wordprocessingml.document Word document
dotx application/vnd.openxmlformats-officedocument.wordprocessingml.template Word template
docm application/vnd.ms-word.document.macroEnabled.12 Word macro-enabled document
xls,xlt application/vnd.ms-excel Excel 97–2003 workbook
xlsx application/vnd.openxmlformats-officedocument.spreadsheetml.sheet Excel workbook
xltx application/vnd.openxmlformats-officedocument.spreadsheetml.template Excel template
xlsm application/vnd.ms-excel.sheet.macroEnabled.12 Excel macro-enabled workbook
xlsb application/vnd.ms-excel.sheet.binary.macroEnabled.12 Excel binary workbook
ppt,pps,pot application/vnd.ms-powerpoint PowerPoint 97–2003 presentation
pptx application/vnd.openxmlformats-officedocument.presentationml.presentation PowerPoint presentation
ppsx application/vnd.openxmlformats-officedocument.presentationml.slideshow PowerPoint slideshow
potx application/vnd.openxmlformats-officedocument.presentationml.template PowerPoint template
pptm application/vnd.ms-powerpoint.presentation.macroEnabled.12 PowerPoint macro-enabled presentation
vsdx application/vnd.ms-visio.drawing Visio drawing
one application/onenote OneNote section
msg application/vnd.ms-outlook Outlook message
pub application/vnd.ms-publisher Publisher document
mpp application/vnd.ms-project Project plan
odt application/vnd.oasis.opendocument.text OpenDocument text
ods application/vnd.oasis.opendocument.spreadsheet OpenDocument spreadsheet
odp application/vnd.oasis.opendocument.presentation OpenDocument presentation
odg application/vnd.oasis.opendocument.graphics OpenDocument drawing
odf application/vnd.oasis.opendocument.formula OpenDocument formula
pages application/vnd.apple.pages Apple Pages document
numbers application/vnd.apple.numbers Apple Numbers spreadsheet
key application/vnd.apple.keynote Apple Keynote presentation
epub application/epub+zip EPUB e-book
mobi application/x-mobipocket-ebook Mobipocket e-book
azw,azw3 application/vnd.amazon.ebook Kindle e-book
fb2 application/x-fictionbook+xml FictionBook e-book
cbz application/vnd.comicbook+zip Comic book archive (ZIP)
cbr application/vnd.comicbook-rar Comic book archive (RAR)
xps application/vnd.ms-xpsdocument XPS document
oxps application/oxps OpenXPS document
ps,eps,ai application/postscript PostScript / Illustrator
indd application/x-indesign InDesign document
sketch application/x-sketch Sketch design
zip application/zip ZIP archive
7z application/x-7z-compressed 7-Zip archive
rar application/vnd.rar RAR archive
tar application/x-tar Tar archive
gz,tgz application/gzip Gzip archive
bz2,tbz2 application/x-bzip2 Bzip2 archive
xz,txz application/x-xz XZ archive
zst application/zstd Zstandard archive
lz application/x-lzip Lzip archive
lz4 application/x-lz4 LZ4 archive
br application/x-brotli Brotli-compressed data
z application/x-compress Unix compress archive
cab application/vnd.ms-cab-compressed Windows cabinet archive
arj application/x-arj ARJ archive
iso application/x-iso9660-image ISO disk image
img application/x-raw-disk-image Raw disk image
dmg application/x-apple-diskimage macOS disk image
vhd,vhdx application/x-vhd Virtual hard disk
qcow2 application/x-qemu-disk QEMU disk image
jar application/java-archive Java archive
war application/x-webarchive Java web archive
class application/java-vm Java class file
apk application/vnd.android.package-archive Android package
xap application/x-silverlight-app Silverlight / Windows Phone app
appx,msix application/appx Windows app package
deb application/vnd.debian.binary-package Debian package
rpm application/x-rpm RPM package
snap application/vnd.snap Snap package
flatpak application/vnd.flatpak Flatpak bundle
appimage application/x-appimage AppImage executable
msi application/x-msdownload Windows installer
exe,dll,com application/vnd.microsoft.portable-executable Windows executable
so application/x-sharedlib Shared library
o application/x-object Object file
elf application/x-executable ELF executable
wasm application/wasm WebAssembly module
swf application/x-shockwave-flash Flash movie
bin application/octet-stream Binary data
dat application/octet-stream Generic data file
torrent application/x-bittorrent BitTorrent file
woff font/woff WOFF font
woff2 font/woff2 WOFF2 font
ttf font/ttf TrueType font
otf font/otf OpenType font
ttc font/collection Font collection
eot application/vnd.ms-fontobject Embedded OpenType font
pfb application/x-font-type1 Type 1 font
glb model/gltf-binary glTF binary 3D model
gltf model/gltf+json glTF 3D model
obj model/obj Wavefront OBJ model
mtl model/mtl Wavefront material
stl model/stl STL 3D model (printing)
3mf model/3mf 3MF 3D printing model
fbx application/vnd.autodesk.fbx Autodesk FBX model
dae model/vnd.collada+xml COLLADA model
usdz model/vnd.usdz+zip USDZ 3D model
ply model/x-ply PLY point cloud
step,stp model/step STEP CAD model
dwg image/vnd.dwg AutoCAD drawing
dxf image/vnd.dxf DXF drawing exchange
blend application/x-blender Blender scene
gcode text/x-gcode G-code (CNC / 3D printer)
kml application/vnd.google-earth.kml+xml KML map data
kmz application/vnd.google-earth.kmz KMZ map data (zipped)
gpx application/gpx+xml GPX GPS track
eml message/rfc822 Email message
mbox application/mbox Mailbox
p7s application/pkcs7-signature S/MIME signature
p7m application/pkcs7-mime S/MIME encrypted message
p12,pfx application/x-pkcs12 PKCS #12 certificate bundle
cer,crt,der application/pkix-cert X.509 certificate
pem application/x-pem-file PEM certificate or key
crl application/pkix-crl Certificate revocation list
asc application/pgp-signature PGP signature or key (ASCII)
gpg,pgp application/pgp-encrypted PGP encrypted data
sig application/pgp-signature Detached signature
jks application/x-java-keystore Java keystore
kdbx application/x-keepass2 KeePass database
ovpn application/x-openvpn-profile OpenVPN profile
mobileconfig application/x-apple-aspen-config Apple configuration profile
sqlite,db,sqlite3 application/vnd.sqlite3 SQLite database
mdb application/x-msaccess Access database
accdb application/msaccess Access database (2007+)
parquet application/vnd.apache.parquet Parquet columnar data
avro application/avro Avro data
arrow application/vnd.apache.arrow.file Arrow data
h5,hdf5 application/x-hdf5 HDF5 data
nc application/x-netcdf NetCDF data
npy application/x-npy NumPy array
pkl,pickle application/x-pickle Python pickle
ipynb application/x-ipynb+json Jupyter notebook
rdata,rda application/x-r-data R data file
sav application/x-spss-sav SPSS data
dta application/x-stata-dta Stata data
mat application/x-matlab-data MATLAB data
xlf,xliff application/xliff+xml XLIFF translation
po text/x-gettext-translation Gettext translation
mo application/x-gettext-translation Gettext compiled translation
rss application/rss+xml RSS feed
atom application/atom+xml Atom feed
opml text/x-opml OPML outline
xhtml,xht application/xhtml+xml XHTML document
mht,mhtml multipart/related Web archive (MHTML)
webarchive application/x-webarchive Safari web archive
url application/internet-shortcut Windows internet shortcut
webloc application/x-webloc macOS web shortcut
desktop application/x-desktop Linux desktop entry
lnk application/x-ms-shortcut Windows shortcut
reg text/x-ms-regedit Windows registry file
plist application/x-plist Apple property list
nfo text/x-nfo Info text file
`;

const items: RefItem[] = raw.trim().split('\n').map((line) => {
  const [exts, type, ...rest] = line.split(' ');
  const list = exts.split(',');
  const top = type.split('/')[0];
  return {
    id: `${exts}:${type}`,
    title: list.map((e) => `.${e}`).join('  '),
    group: top,
    summary: rest.join(' '),
    code: type,
    terms: list.join(' '),
  };
});

export default items;
