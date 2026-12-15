const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");
const test = require("node:test");
const { assemble } = require("../dist/host/assemble");

function workspace(context) {
  const path = mkdtempSync(join(tmpdir(), "svg-editor-test-"));
  context.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

function session() {
  const cli = assemble(["--base"]);
  return command => cli.runLine(command);
}

function runScript(cwd, commands) {
  const run = spawnSync(process.execPath, [resolve(__dirname, "../dist/index.js"), "--base"], {
    cwd,
    input: commands.join("\n") + "\n",
    encoding: "utf8",
  });
  assert.ifError(run.error);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, "");
  return run.stdout.trimEnd();
}

test("script replay builds, edits and saves the two-node flowchart", context => {
  const cwd = workspace(context);
  const output = runScript(cwd, [
    "# Lab 1 flowchart",
    "init 800 600",
    "create g flowchart",
    "create g node1 in flowchart",
    "create rect start 120 100 160 60 #4a90d9 in node1",
    'create text start-label 155 135 "开始" in node1',
    "create g node2 in flowchart",
    "create rect process 520 100 160 60 #f5a623 in node2",
    'create text process-label 545 135 "处理数据" in node2',
    "create line arrow1 280 130 520 130 black in flowchart",
    "move node2 0 100",
    "undo",
    'set process-label text "处理数据 v2"',
    "tree",
    "save flowchart.svg",
    "undo",
  ]);
  assert.match(output, /g#node2 moved by \(0,100\)\ng#node2 moved back by \(0,-100\)/);
  assert.match(output, /│   └── text#process-label +\(545,135\) "处理数据 v2"/);
  assert.match(output, /saved to flowchart.svg \(8 elements\)\nerror: undo not allowed after io command$/);
  const svg = readFileSync(join(cwd, "flowchart.svg"), "utf8");
  assert.match(svg, /<g id="node2">\n {6}<rect id="process" x="520" y="100"/);
  assert.match(svg, /<text id="process-label" x="545" y="135">处理数据 v2<\/text>/);
  assert.doesNotMatch(svg, /transform=/);

  const readBack = runScript(cwd, ["read flowchart.svg", "tree flowchart", "show arrow1"]);
  assert.match(readBack, /read flowchart.svg \(8 elements\)/);
  assert.match(readBack, /line#arrow1 {2}parent=g#flowchart/);
});

test("help lists command syntax and blank lines and comments are ignored", () => {
  const run = session();
  assert.equal(run("  # comment"), undefined);
  assert.equal(run(""), undefined);
  const help = run("help").split("\n");
  assert.deepEqual(help.map(line => line.split(" ")[0]), [
    "init", "read", "save", "canvas", "create", "delete", "move", "scale", "set",
    "group", "ungroup", "addto", "front", "back", "tree", "show", "help", "undo", "redo",
  ]);
  assert.equal(run("tree"), "error: no document. use 'init' or 'read' first");
  assert.equal(run("unknown"), "error: unknown command: unknown");
  assert.equal(run('init "500'), "error: unterminated double quote");
});

test("all six built-in types support geometry and case-sensitive ids", () => {
  const run = session();
  assert.equal(run("init"), "canvas 800x600 created");
  run("create g scene");
  run("create rect R 10.5 20 30 40 in scene");
  run("create circle r 4 5 6 #00f in scene");
  run("create ellipse e 1 2 3 4 in scene");
  run("create line l 1 2 3 4 in scene");
  run('create text t 5 6 "" in scene');
  assert.equal(run("create circle r 1 2 3"), "error: id already exists: r");
  assert.equal(run('create box b 1 2 10 10 "label"'), "error: unknown shape type: box (is the plugin loaded?)");
  assert.equal(run("create g other in missing"), "error: no such container: missing");
  assert.equal(run("create g other in R"), "error: not a container: R");
  assert.equal(run("scale scene 2"), "g#scene scaled by 2");
  assert.match(run("tree scene"), /rect#R +x=21 y=40 w=60 h=80/);
  assert.match(run("tree scene"), /circle#r +cx=8 cy=10 r=12 fill=#00f/);
  assert.match(run("tree scene"), /ellipse#e +cx=2 cy=4 rx=6 ry=8/);
  assert.match(run("tree scene"), /line#l +\(2,4\) -> \(6,8\)/);
  assert.match(run("tree scene"), /text#t +\(10,12\) ""/);
  assert.equal(run("move l -2 0.5"), "line#l moved by (-2,0.5)");
  assert.match(run("show l"), /\(0,4\.5\) -> \(4,8\.5\)/);
  assert.equal(run("set e rx 7"), "ellipse#e updated: rx=7");
  assert.equal(run("set R stroke-width 1.25"), "rect#R updated: stroke-width=1.25");
  assert.equal(run("set scene opacity 0.5"), "error: unknown attribute: opacity");
  assert.equal(run("scale scene 0"), "error: scale factor must be positive");
});

test("group keeps document order and undo restores original parents and sibling indices", () => {
  const run = session();
  run("init");
  run("create g left");
  run("create g right");
  run("create rect x 0 0 4 4 in left");
  run("create rect y 0 0 4 4 in left");
  run("create circle z 0 0 2 in right");
  const before = run("tree");
  assert.equal(run("group gathered z x"), "g#gathered created with 2 children");
  const grouped = run("tree gathered");
  assert.match(grouped, /├── rect#x.*\n└── circle#z/);
  assert.match(run("show y"), /parent=g#left/);
  run("undo");
  assert.equal(run("tree"), before);
  run("redo");
  assert.equal(run("tree gathered"), grouped);
  assert.equal(run("group cycle gathered z"), "error: cannot group a container into its own descendant: gathered");
  assert.equal(run("addto gathered gathered"), "error: cannot group a container into its own descendant: gathered");
  assert.equal(run("ungroup gathered"), "error: cannot ungroup top-level container: gathered");
});

test("ungroup promotes children in place, and addto and stacking stay within the selected group", () => {
  const run = session();
  run("init");
  run("create g scene");
  run("create circle first 0 0 1 in scene");
  run("create g nested in scene");
  run("create rect a 0 0 10 10 in nested");
  run("create rect b 10 0 10 10 in nested");
  run("create circle last 0 0 1 in scene");
  run("move nested 5 6");
  run("set nested fill red");
  assert.equal(run("addto nested scene"), "error: cannot group a container into its own descendant: scene");
  const before = run("tree");
  run("ungroup nested");
  const promoted = run("tree scene");
  assert.match(promoted, /circle#first.*\n├── rect#a.*\n├── rect#b.*\n└── circle#last/);
  assert.match(run("show a"), /transform=translate\(5,6\)\n  fill=red/);
  run("undo");
  assert.equal(run("tree"), before);
  run("redo");
  run("front a");
  assert.match(run("tree scene"), /└── rect#a/);
  run("back last");
  assert.match(run("tree scene"), /g#scene\n├── circle#last/);
  run("create g other");
  run("addto other a");
  assert.match(run("show a"), /parent=g#other/);
  run("delete other");
  assert.equal(run("show a"), "error: no such shape: a");
  run("undo");
  assert.match(run("show a"), /parent=g#other/);
});

test("failed compound edits are atomic and do not consume undo or redo", () => {
  const run = session();
  run("init");
  run("create g group1");
  run("create rect small 1 1 10 10 in group1");
  run("create rect big 1 1 1e308 10 in group1");
  run("move small 1 0");
  run("undo");
  const before = run("tree");
  assert.equal(run("scale group1 2"), "error: invalid number for width: Infinity");
  assert.equal(run("tree"), before);
  assert.equal(run("group bad small missing"), "error: no such shape: missing");
  assert.equal(run("tree"), before);
  assert.equal(run("redo"), "rect#small moved to (2,1)");
  run("undo");
  run("set small fill blue");
  assert.equal(run("redo"), "error: nothing to redo");
  run("undo");
  assert.equal(run("tree"), before);
});

test("document operations enforce history boundaries while canvas display preserves history", context => {
  const out = join(workspace(context), "out.svg");
  const run = session();
  run("init 200");
  assert.equal(run("redo"), "error: undo not allowed after io command");
  run("create g a");
  assert.equal(run("canvas"), "canvas 200x600");
  assert.equal(run("undo"), "g#a deleted");
  assert.equal(run("redo"), "g#a created");
  assert.equal(run("canvas 300 20.5"), "canvas resized to 300x20.5");
  assert.equal(run("undo"), "error: undo not allowed after io command");
  run("create g b");
  run("undo");
  assert.equal(run("undo"), "error: nothing to undo");
  run('save "' + out + '"');
  assert.equal(run("redo"), "error: undo not allowed after io command");
  run('read "' + out + '"');
  assert.equal(run("canvas"), "canvas 300x20.5");
  run("create g c");
  assert.equal(run("save"), "saved to " + out + " (2 elements)");
  assert.match(readFileSync(out, "utf8"), /<g id="c"\/>/);
});

test("reading normalizes pixel lengths, assigns ids without collisions and preserves text", context => {
  const cwd = workspace(context);
  const inFile = join(cwd, "external file.svg");
  const outFile = join(cwd, "round trip.svg");
  writeFileSync(inFile, [
    '<svg xmlns="http://www.w3.org/2000/svg" width="400px" height="300" viewBox="-2 -4 400 300">',
    '<rect x="1px" y="2" width="10.5px" height="20"/>',
    '<g id="layer" transform="translate(5,6)"><rect id="rect1"/><text x="3" y="6">A &amp; B <![CDATA[<c>]]></text></g>',
    "</svg>",
  ].join(""));
  const run = session();
  const result = run('read "' + inFile + '"');
  assert.match(result, /^warning: assigned id rect2 to unnamed <rect>\nwarning: assigned id text1 to unnamed <text>\n/);
  assert.match(run("show text1"), /"A & B <c>"/);
  run('save "' + outFile + '"');
  const saved = readFileSync(outFile, "utf8");
  assert.match(saved, /viewBox="-2 -4 400 300"/);
  assert.match(saved, /<rect id="rect2" x="1" y="2" width="10.5" height="20"\/>/);
  assert.match(saved, /<g id="layer" transform="translate\(5,6\)">/);
  assert.match(saved, /A &amp; B &lt;c&gt;/);
  assert.match(run('read "' + outFile + '"'), /^read /);
  assert.match(run("show text1"), /"A & B <c>"/);
});

test("failed reads and saves preserve document and history", context => {
  const cwd = workspace(context);
  const invalid = join(cwd, "invalid.svg");
  const missing = join(cwd, "missing.svg");
  writeFileSync(invalid, '<svg><rect id="x"/><g id="x"/></svg>');
  const run = session();
  run("init");
  run("create rect a 1 2 3 4");
  run("move a 2 0");
  run("undo");
  const before = run("tree");
  assert.equal(run('read "' + invalid + '"'), "error: invalid svg: id already exists: x");
  assert.equal(run('read "' + missing + '"'), "error: cannot read file: " + missing);
  const noDir = join(cwd, "missing", "out.svg");
  assert.equal(run('save "' + noDir + '"'), "error: cannot write file: " + noDir);
  assert.equal(run("tree"), before);
  assert.equal(run("redo"), "rect#a moved to (3,2)");
  writeFileSync(invalid, "<svg><g></svg>");
  assert.match(run('read "' + invalid + '"'), /^error: invalid svg:/);
  writeFileSync(invalid, '<!DOCTYPE svg SYSTEM "file:///not-accessed"><svg/>');
  assert.equal(run('read "' + invalid + '"'), "error: invalid svg: DOCTYPE is not supported");
});

test("IDs, display styles and quoted text are escaped in the saved XML", context => {
  const out = join(workspace(context), "text.svg");
  const run = session();
  run("init");
  assert.equal(run('create rect "x&y" 1 2 3 4'), "rect#x&y created");
  assert.equal(run('set "x&y" fill ' + '"a\\"b"'), 'rect#x&y updated: fill=a"b');
  assert.equal(run('create text title 1 2 ' + '"a \\"quote\\" & <br>"'), "text#title created");
  assert.equal(run("set title text " + String.fromCharCode(1)), "error: invalid XML character in text");
  assert.equal(run('save "' + out + '"'), "saved to " + out + " (2 elements)");
  const xml = readFileSync(out, "utf8");
  assert.match(xml, /id="x&amp;y"[^>]*fill="a&quot;b"/);
  assert.match(xml, /a "quote" &amp; &lt;br&gt;/);
  run('read "' + out + '"');
  assert.match(run("show title"), /"a \\"quote\\" & <br>"/);
});

test("undo reports the exact saved position even when movement loses floating-point precision", () => {
  const run = session();
  run("init");
  run("create rect a 0.1 0.2 1 1");
  run("move a 1e20 0");
  assert.equal(run("undo"), "rect#a moved back to (0.1,0.2)");
  assert.match(run("show a"), /x=0\.1 y=0\.2/);
});
