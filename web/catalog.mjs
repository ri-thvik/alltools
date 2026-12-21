export const categories = {
  pdf: ["PDF", "Organize, convert and inspect documents.", "#ef4444"],
  image: [
    "Image",
    "Edit photos, adjust dimensions and convert formats.",
    "#8b50e8",
  ],
  text: ["Text", "Write, clean and analyze your text.", "#0ca574"],
  developer: ["Developer", "Format code, validate and debug data.", "#3478ed"],
  data: ["Data", "Explore spreadsheets and clean records.", "#059ca8"],
  productivity: [
    "Productivity",
    "Calculate, generate and manage time.",
    "#ea8b13",
  ],
  files: ["File", "Inspect, package and compare local files.", "#db4592"],
};
const rows = `pdf
PDF Merger|Combine multiple PDFs into one file.|join combine documents
PDF Splitter|Split a PDF into separate files.|divide pages
PDF Compressor|Optimize PDF structure and file size.|reduce shrink
PDF to Images|Render pages as PNG or JPG images.|jpeg
Images to PDF|Turn a collection of images into a PDF.|jpg png
PDF Rotator|Rotate selected pages of a PDF.
PDF Page Extractor|Save selected pages in a new PDF.
PDF Page Reorder|Preview and rearrange PDF pages.
PDF Metadata Viewer|Inspect document details and properties.
PDF Text Extractor|Copy selectable text from a document.
PDF OCR|Recognize printed text in scanned pages.
PDF Password Utility|Check PDF encryption status locally.
image
Image Compressor|Reduce image file size with quality control.|shrink jpg optimize
Image Resizer|Change image dimensions in pixels.|scale
Image Converter|Convert between PNG, JPG and WebP.|jpeg
Image Cropper|Select and save part of an image.
Image Rotator|Rotate or flip a photograph.
Image Watermark|Overlay a custom text signature.
Image to Base64|Encode a picture as a data URL.
Base64 to Image|Decode an encoded picture.
Image Color Picker|Sample pixel colors in HEX, RGB and HSL.|eyedropper
Image Metadata Viewer|Read dimensions and available EXIF data.
Image Background Remover|Isolate subjects with local segmentation.|transparent cutout
Text Background Remover|Separate lettering from a plain background.
Image Enhancer|Adjust brightness, contrast and saturation.
Screenshot Editor|Crop, annotate and highlight screenshots.
Image to Text|Recognize printed words in pictures.|ocr
text
Word Counter|Count words, characters and reading time.
Case Converter|Switch between five capitalization styles.
Remove Duplicate Lines|Keep the first occurrence of each line.
Text Diff Checker|Highlight changes between two texts.|compare
Find and Replace|Replace matching phrases in bulk.
Remove Extra Spaces|Clean up whitespace and line breaks.
Lorem Ipsum Generator|Generate sample text for layouts.
Markdown Editor|Write Markdown with a live preview.
Text Reverser|Reverse characters, words or lines.
Text Sorter|Order lines alphabetically.
Text to Slug|Make URL-friendly slugs from titles.
URL Encoder and Decoder|Escape and unescape URL characters.
Text Statistics|Analyze word frequency and reading time.
developer
JSON Formatter|Format and beautify JSON data.|pretty print
JSON Validator|Check JSON syntax for errors.
JSON Minifier|Strip unnecessary JSON whitespace.
JSON Viewer|Explore objects in a collapsible tree.
JSON Diff|Compare two JSON documents.
CSV to JSON|Turn CSV records into JSON objects.
JSON to CSV|Export an array of objects as CSV.
HTML Formatter|Indent and beautify HTML markup.
CSS Formatter|Clean up CSS style rules.
JavaScript Formatter|Format JavaScript source code.|js prettier
SQL Formatter|Make database queries easier to read.
Regex Tester|Find pattern matches in sample text.|regular expression
Base64 Encoder and Decoder|Encode and decode UTF-8 text.
UUID Generator|Create random version 4 identifiers.|guid
Hash Generator|Compute SHA digests of text.|checksum
JWT Decoder|Inspect token headers and payloads.
Color Converter|Convert HEX, RGB and HSL colors.
Code Screenshot Generator|Turn highlighted source code into a PNG.
HTML Previewer|Preview static HTML in isolation.
data
CSV Viewer|Browse rows in a searchable table.
CSV Cleaner|Trim cells and remove empty or repeated rows.
CSV Analyzer|Count rows, columns and missing values.
Duplicate Row Finder|Find repeated records in a CSV.
Mock Data Generator|Generate synthetic records for testing.
Excel Viewer|Browse worksheets in XLSX files.
Excel to CSV|Save a worksheet as comma-separated values.|xlsx
CSV to Excel|Create a spreadsheet from CSV data.|xlsx
productivity
QR Code Generator|Create QR codes for links, text and more.
Password Generator|Generate strong, random passwords.|secure
Percentage Calculator|Calculate percentages and relative changes.
Age Calculator|Calculate years, months and days since birth.
Date Calculator|Add days or find the time between dates.
Unit Converter|Convert length, weight, speed and more.
File Size Converter|Convert bytes and larger storage units.
Timestamp Converter|Convert Unix seconds and readable dates.
Calculator|Perform basic arithmetic.
Stopwatch|Measure elapsed time and record laps.
Countdown Timer|Count down from a chosen duration.
Random Number Generator|Pick an integer within a range.
Random Choice Picker|Choose a random item from a list.
files
File Information Viewer|Inspect names, types, sizes and dates.
File Hash Checker|Compute SHA-256 checksums.
Bulk File Renamer|Rename copies with a custom pattern.
ZIP Creator|Bundle multiple files into a ZIP archive.
ZIP Extractor|Browse and unpack a ZIP archive.|unzip
Duplicate File Finder|Compare file sizes and SHA-256 hashes.
File Type Detector|Check common signatures and reported types.
Image Contact Sheet Generator|Make a thumbnail grid from pictures.
File Comparison|Highlight differences in two text files.`;
export const popular = [
  "pdf-merger",
  "image-compressor",
  "json-formatter",
  "word-counter",
  "qr-generator",
  "pdf-splitter",
  "password-generator",
  "image-converter",
];
export const featured = [
  "markdown-editor",
  "image-color-picker",
  "csv-analyzer",
  "zip-creator",
];
let cat;
export const tools = rows.split("\n").flatMap((row) => {
  if (!row.includes("|")) {
    cat = row;
    return [];
  }
  const [name, desc, keywords = ""] = row.split("|"),
    id = name.toLowerCase().replaceAll(" ", "-").replace("qr-code", "qr");
  return [
    {
      cat,
      id,
      name,
      desc,
      keywords,
      url: "/tools/" + id,
      popular: popular.includes(id),
      featured: featured.includes(id),
    },
  ];
});
export const lookup = (id) => tools.find((t) => t.id === id);
