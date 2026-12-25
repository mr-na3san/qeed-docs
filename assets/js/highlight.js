/* Qeed docs: a small, dependency-free syntax highlighter.
   One pass per line over a single ordered regex, so a keyword inside a string
   or a comment is never re-highlighted. Escapes as it emits. */
(function () {
  'use strict';

  var KEYWORDS = ('const let var function return if else for while do break continue new class extends ' +
    'require module exports await async try catch finally throw typeof instanceof of in delete void yield ' +
    'import from export default static get set this super null true false undefined NaN Infinity').split(' ');

  var KEYWORDS_BASH = ('npm node npx install cd mkdir rm cp mv ls cat echo export set unset git curl ' +
    'sqlite3 if then fi for do done while function').split(' ');

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function wrap(cls, text) {
    return '<span class="tok-' + cls + '">' + esc(text) + '</span>';
  }

  function jsLine(line, state) {
    var out = '';
    var i = 0;
    while (i < line.length) {
      var rest = line.slice(i);
      var m;
      if (state.inBlock) {
        m = /^[\s\S]*?\*\//.exec(rest);
        if (m) { out += wrap('com', m[0]); i += m[0].length; state.inBlock = false; }
        else { out += wrap('com', rest); i = line.length; }
        continue;
      }
      if ((m = /^\/\/[^\n]*/.exec(rest))) { out += wrap('com', m[0]); i += m[0].length; continue; }
      if ((m = /^\/\*[\s\S]*?\*\//.exec(rest))) { out += wrap('com', m[0]); i += m[0].length; continue; }
      if ((m = /^\/\*[\s\S]*$/.exec(rest))) { out += wrap('com', m[0]); i = line.length; state.inBlock = true; continue; }
      if ((m = /^(['"`])(?:\\[\s\S]|(?!\1)[^\\])*\1?/.exec(rest))) { out += wrap('str', m[0]); i += m[0].length; continue; }
      if ((m = /^0x[0-9a-fA-F]+n?|^\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?n?/.exec(rest))) { out += wrap('num', m[0]); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_$][\w$]*/.exec(rest))) {
        var word = m[0];
        var next = rest.slice(word.length).match(/^\s*\(/);
        var cls = KEYWORDS.indexOf(word) !== -1 ? (word === 'true' || word === 'false' || word === 'null' || word === 'undefined' ? 'bool' : 'kw')
          : next ? 'fn' : null;
        out += cls ? wrap(cls, word) : esc(word);
        i += word.length;
        continue;
      }
      if ((m = /^[{}()[\];:,.]/.exec(rest))) { out += wrap('punc', m[0]); i += 1; continue; }
      if ((m = /^(?:=>|===|!==|==|!=|<=|>=|\+\+|--|\+=|-=|\*\*|[+\-*/%=<>!&|?~^])/.exec(rest))) {
        out += wrap('punc', m[0]); i += m[0].length; continue;
      }
      out += esc(line[i]);
      i += 1;
    }
    return out;
  }

  function bashLine(line) {
    var m = /^(\s*)(#.*)$/.exec(line);
    if (m) return esc(m[1]) + wrap('com', m[2]);
    var out = '';
    var rest = line;
    while (rest.length) {
      var hit = /^(\s*)(-{1,2}[\w-]+)/.exec(rest);
      if (hit) { out += esc(hit[1]) + wrap('key', hit[2]); rest = rest.slice(hit[0].length); continue; }
      hit = /^(['"][^'"]*['"])/.exec(rest);
      if (hit) { out += wrap('str', hit[1]); rest = rest.slice(hit[0].length); continue; }
      hit = /^([\w./@:-]+)/.exec(rest);
      if (hit) {
        var word = hit[1];
        out += KEYWORDS_BASH.indexOf(word) !== -1 ? wrap('kw', word) : esc(word);
        rest = rest.slice(word.length);
        continue;
      }
      out += esc(rest[0]);
      rest = rest.slice(1);
    }
    return out;
  }

  function jsonLine(line) {
    return line.replace(/(&|<|>)/g, function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;'; })
      .replace(/("(?:\\.|[^"\\])*")(\s*:)?/g, function (all, str, colon) {
        return colon ? '<span class="tok-key">' + str + '</span>' + colon : '<span class="tok-str">' + str + '</span>';
      })
      .replace(/\b(true|false|null)\b/g, '<span class="tok-bool">$1</span>')
      .replace(/(?<![\w"])(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)(?![\w"])/g, '<span class="tok-num">$1</span>');
  }

  function highlight(code, lang) {
    var lines = String(code).split('\n');
    if (lang === 'text') return esc(code);
    if (lang === 'bash') return lines.map(bashLine).join('\n');
    if (lang === 'json') return lines.map(jsonLine).join('\n');
    var state = { inBlock: false };
    return lines.map(function (line) { return jsLine(line, state); }).join('\n');
  }

  function run(root) {
    var blocks = (root || document).querySelectorAll('pre.code[data-lang]');
    for (var i = 0; i < blocks.length; i += 1) {
      var pre = blocks[i];
      if (pre.dataset.highlighted === '1') continue;
      var lang = pre.dataset.lang;
      if (lang === 'text') { pre.dataset.highlighted = '1'; continue; }
      var code = pre.querySelector('code');
      if (!code) continue;
      code.innerHTML = highlight(code.textContent, lang);
      pre.dataset.highlighted = '1';
    }
  }

  window.QeedHighlight = { highlight: highlight, run: run };
})();
