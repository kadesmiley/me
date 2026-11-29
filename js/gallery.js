// The Photo Album: builds the gallery from whatever is in the photos/ folder.
//
// TO ADD A PHOTO, just put it in coffee-table/photo-album/photos/ and
// name the file:
//     10-12-2026. Male Rufous in hand on Shaw Island.jpg
// = taken October 12, 2026 (month-day-year), and the caption is
// everything after the date. The date is optional:
//     Turkey Vulture.jpg   -> caption "Turkey Vulture", no date
// (Resize big camera files to ~1600px wide first so the page loads fast.)
//
// The page has a spot like:
//     <div class="gallery" data-folder="photos/"></div>
//
// How the page finds the files:
//   - On the real site, the deploy (.github/workflows/static.yml) writes
//     photos/files.txt, a list of everything in the folder, every push.
//   - Previewing on your computer (Live Server), there's no files.txt, so
//     it reads the folder itself instead.
//
// The grid squares use small copies (photos/thumbs/, also made by the
// deploy — see .github/make-thumbs.py) so the page loads fast. Clicking a
// photo opens the full-size original. On your computer there are no small
// copies, so the grid just uses the originals.
//
// A "Sort:" button above the gallery flips between newest and oldest
// first. Photos with no date go at the end either way.
// Clicking a photo opens it larger with its date and caption; click
// anywhere or press Esc to close.
(function () {
	var PICTURE = /\.(jpe?g|png|gif|webp|avif)$/i;

	document.querySelectorAll(".gallery[data-folder]").forEach(function (gallery) {
		var folder = gallery.getAttribute("data-folder");
		var thumbs = false; // are there small copies? (only on the real site)

		fetch(folder + "files.txt", { cache: "no-store" })
			.then(function (response) {
				if (!response.ok) throw new Error(response.status);
				thumbs = true; // files.txt and thumbs/ are made by the same deploy
				return response.text().then(function (text) { return text.split(/\r?\n/); });
			})
			.catch(readFolder)
			.then(function (names) {
				var photos = names
					.map(function (name) { return name.trim(); })
					.filter(function (name) { return PICTURE.test(name); })
					.map(readName);
				if (!photos.length) {
					gallery.outerHTML = '<p class="muted">No photos yet.</p>';
					return;
				}
				build(gallery, folder, photos, thumbs);
			})
			.catch(function () {
				gallery.outerHTML = '<p class="muted">Couldn\'t load the photos. (Opening the file directly? Use Live Server.)</p>';
			});

		// no files.txt (on your computer): read the folder's own page, which
		// Live Server and most local servers show as a list of links
		function readFolder() {
			return fetch(folder, { cache: "no-store" })
				.then(function (response) {
					if (!response.ok) throw new Error(response.status);
					return response.text();
				})
				.then(function (html) {
					var page = new DOMParser().parseFromString(html, "text/html");
					var names = [];
					page.querySelectorAll("a[href]").forEach(function (link) {
						var name = decodeURIComponent(link.getAttribute("href").split(/[?#]/)[0].split("/").pop());
						if (name && names.indexOf(name) === -1) names.push(name);
					});
					return names;
				});
		}
	});

	// "10-12-2026. Male Rufous.jpg" -> { file, date: "2026-10-12", shown: "October 12, 2026", caption: "Male Rufous" }
	function readName(file) {
		var words = file.replace(PICTURE, "");
		var photo = { file: file, date: "", shown: "", caption: words };
		var m = words.match(/^(\d{1,2})-(\d{1,2})-(\d{4})[.\s_-]*(.*)$/);
		if (m) {
			var month = parseInt(m[1], 10), day = parseInt(m[2], 10), year = m[3];
			photo.date = year + "-" + pad(month) + "-" + pad(day); // "2026-10-12" sorts correctly as text
			photo.shown = MONTHS[month - 1] ? MONTHS[month - 1] + " " + day + ", " + year : "";
			photo.caption = m[4];
		}
		photo.caption = photo.caption.trim();
		return photo;
	}

	var MONTHS = ["January", "February", "March", "April", "May", "June", "July",
		"August", "September", "October", "November", "December"];

	function pad(n) { return (n < 10 ? "0" : "") + n; }

	function build(gallery, folder, photos, thumbs) {
		// one popup, reused for every photo
		var popup = document.createElement("dialog");
		popup.className = "lightbox";
		var big = document.createElement("img");
		var caption = document.createElement("p");
		popup.appendChild(big);
		popup.appendChild(caption);
		document.body.appendChild(popup);
		popup.addEventListener("click", function () { popup.close(); });

		// one square tile per photo
		photos.forEach(function (photo) {
			var src = folder + encodeURIComponent(photo.file);
			var link = document.createElement("a");
			link.href = src;
			var img = document.createElement("img");
			img.src = thumbs ? folder + "thumbs/" + encodeURIComponent(photo.file) : src;
			img.onerror = function () { img.onerror = null; img.src = src; }; // no small copy? use the original
			img.alt = photo.caption;
			img.loading = "lazy";
			link.appendChild(img);
			link.addEventListener("click", function (event) {
				event.preventDefault();
				big.src = src;
				big.alt = photo.caption;
				caption.textContent = [photo.shown, photo.caption].filter(Boolean).join(" · ");
				caption.hidden = caption.textContent === "";
				popup.showModal();
			});
			photo.tile = link;
		});

		// the Newest / Oldest button, styled like the other pages' search bars
		var newestFirst = true;
		if (photos.length > 1) {
			var bar = document.createElement("div");
			bar.className = "search-bar";
			var button = document.createElement("button");
			button.type = "button";
			bar.appendChild(button);
			gallery.parentNode.insertBefore(bar, gallery);
			button.addEventListener("click", function () {
				newestFirst = !newestFirst;
				show();
			});
		}

		function show() {
			photos.slice().sort(function (a, b) {
				if (!a.date || !b.date) return (a.date ? -1 : 0) - (b.date ? -1 : 0) || a.caption.localeCompare(b.caption); // no date = last
				if (a.date === b.date) return a.caption.localeCompare(b.caption);
				return newestFirst ? (a.date < b.date ? 1 : -1) : (a.date < b.date ? -1 : 1);
			}).forEach(function (photo) {
				gallery.appendChild(photo.tile); // moving each one to the end puts them in order
			});
			if (button) button.textContent = newestFirst ? "Sort: Newest first ↓" : "Sort: Oldest first ↑";
		}

		show();
	}
})();
