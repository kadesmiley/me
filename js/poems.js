// Builds the Poem of the Week page from a plain text file (poems.txt),
// so a new poem can be added in Notepad (or on github.com from a phone)
// instead of in HTML.
//
// The page has a spot like:
//     <div class="poem-list" data-file="poems.txt"></div>
//
// In the text file: poems are separated by a line with just ---,
// lines starting with # are ignored, and each poem is "Name: value"
// lines (Title, Poet, Week). The lines after "Poem:" are the poem,
// kept exactly as typed (line breaks, indents, blank line = new
// stanza). The lines after "Notes:" are the notes (blank line = new
// paragraph). The poem at the BOTTOM of the file is this week's — it's
// shown big at the top. The rest go under "Past Poems", newest first,
// each one a box you click to open.
(function () {
	document.querySelectorAll(".poem-list").forEach(function (list) {
		fetch(list.getAttribute("data-file"), { cache: "no-store" }) // always the latest version
			.then(function (response) {
				if (!response.ok) throw new Error(response.status);
				return response.text();
			})
			.then(function (text) {
				var poems = text
					.split(/\r?\n/)
					.filter(function (line) { return line.trim().charAt(0) !== "#"; })
					.join("\n")
					.split(/^\s*-{3,}\s*$/m)        // one chunk per poem
					.map(readPoem)
					.filter(function (p) { return p.title; });

				list.innerHTML = "";
				if (!poems.length) {
					list.innerHTML = '<p class="muted">No poem picked yet.</p>';
					return;
				}

				// the week counter: the first poem in the file is Week 1,
				// the next is Week 2, and so on — counted automatically
				poems.forEach(function (p, i) { p.number = i + 1; });

				poems.reverse(); // newest (bottom of the file) first

				// this week's poem: the big box
				list.appendChild(makeFeatured(poems[0]));

				// every older one: a box you click to open
				if (poems.length > 1) {
					var heading = document.createElement("h2");
					heading.className = "poem-history-title";
					heading.textContent = "Past Poems";
					list.appendChild(heading);

					poems.slice(1).forEach(function (p) { list.appendChild(makePast(p)); });
				}
			})
			.catch(function () {
				list.innerHTML = '<p class="muted">Couldn\'t load the poems. (Opening the file directly? Use Live Server.)</p>';
			});

		// "Title: Ozymandias" lines -> { title: "Ozymandias", ... }
		// After "Poem:" every line belongs to the poem (until "Notes:"),
		// after "Notes:" every line belongs to the notes.
		function readPoem(chunk) {
			var p = {}, poemLines = null, noteLines = null;
			chunk.split("\n").forEach(function (line) {
				if (noteLines) { noteLines.push(line); return; }
				if (poemLines) {
					var n = line.match(/^\s*Notes\s*:\s*(.*)$/i);
					if (n) noteLines = [n[1]];
					else poemLines.push(line);
					return;
				}
				var m = line.match(/^\s*([A-Za-z ]+?)\s*:\s*(.*)$/);
				if (!m) return;
				var key = m[1].toLowerCase();
				if (key === "poem") poemLines = m[2].trim() ? [m[2]] : [];
				else if (key === "notes") noteLines = [m[2]];
				else p[key] = m[2].trim();
			});

			// the poem: split into stanzas on blank lines, but keep each
			// line (and its indent) as it was typed
			var poemText = (poemLines || []).join("\n")
				.replace(/^\s*\n/, "")      // blank lines before the first line
				.replace(/\s+$/, "");        // blank lines after the last line
			p.stanzas = poemText ? poemText.split(/\n\s*\n/) : [];

			p.paragraphs = (noteLines || []).join("\n").trim().split(/\n\s*\n/)
				.map(function (t) { return t.replace(/\s*\n\s*/g, " ").trim(); })
				.filter(Boolean);

			p.week = p.week || p["week of"] || "";
			return p;
		}

		// the poem's stanzas, then its notes, added into a box
		function addPoemText(box, p) {
			var poem = document.createElement("div");
			poem.className = "poem-text";
			p.stanzas.forEach(function (stanza) {
				var s = document.createElement("p");
				s.textContent = stanza;     // CSS keeps the line breaks + indents
				poem.appendChild(s);
			});
			box.appendChild(poem);

			if (p.paragraphs.length) {
				var notes = document.createElement("div");
				notes.className = "poem-notes";
				p.paragraphs.forEach(function (text) {
					var para = document.createElement("p");
					para.textContent = text;
					notes.appendChild(para);
				});
				box.appendChild(notes);
			}
		}

		function makeFeatured(p) {
			var box = document.createElement("div");
			box.className = "box c4 poem-featured";

			var label = document.createElement("p");
			label.className = "meta poem-label";
			label.textContent = "Week " + p.number + (p.week ? " · " + p.week : "");
			box.appendChild(label);

			var h = document.createElement("h2");
			h.textContent = p.title;
			box.appendChild(h);

			if (p.poet) {
				var poet = document.createElement("p");
				poet.className = "poem-poet";
				poet.textContent = p.poet;
				box.appendChild(poet);
			}

			addPoemText(box, p);
			return box;
		}

		// an older poem: just "Week 3 · Title — Poet" until you click it
		function makePast(p) {
			var box = document.createElement("details");
			box.className = "box c3 poem-past";

			var summary = document.createElement("summary");
			var label = document.createElement("span");
			label.className = "meta poem-label";
			label.textContent = "Week " + p.number + (p.week ? " · " + p.week : "");
			summary.appendChild(label);

			var title = document.createElement("span");
			title.className = "poem-past-title";
			title.textContent = p.title;
			summary.appendChild(title);

			if (p.poet) {
				var poet = document.createElement("span");
				poet.className = "poem-poet";
				poet.textContent = p.poet;
				summary.appendChild(poet);
			}
			box.appendChild(summary);

			addPoemText(box, p);
			return box;
		}
	});
})();
