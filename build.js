const fs = require("fs");
const archiver = require("archiver");
const output = fs.createWriteStream("package-archive.zip");
const archive = archiver("zip", { zlib: { level: 9 } });

const subfolder = "my-project-files";
if (!fs.existsSync(subfolder)) {
  fs.mkdirSync(subfolder);
}

const excludedFiles = [
  subfolder,
  "components",
  "archive.js",
  "build.js",
  ".github",
  ".git",
];
const files = fs.readdirSync(".");
for (const file of files) {
  if (!excludedFiles.includes(file)) {
    fs.renameSync(file, `${subfolder}/${file}`);
  }
}

fs.mkdirSync(`${subfolder}/components`);
fs.renameSync("components/dist", `${subfolder}/components/dist`);

output.on("close", () => {
  console.log("Archive created successfully.");
});
archive.pipe(output);
archive.directory(subfolder, false);
archive.finalize();
