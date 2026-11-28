// Lets phones (and any tall, narrow screen) look around the wide cabin
// pictures by swiping sideways.
//
// The pictures are wide (16:9). On a phone held upright only a slice of
// one fits, so the picture is shown full height and you swipe left/right
// to see the rest (the CSS for this is .hero.pan in style.css).
//
// This script only picks where the picture STARTS, so the important part
// is on screen first. It reads data-pan on the hero:
//     <div class="hero pan" data-pan="38">
// = start with the spot 38% of the way across the picture in the middle
// of the screen (the cabin door). Leave it out to start in the middle.
//
// It also shows a small "swipe to look around" hint that goes away as
// soon as you swipe.
(function () {
	document.querySelectorAll(".hero.pan").forEach(function (hero) {
		var extra = hero.scrollWidth - hero.clientWidth;
		if (extra <= 0) return; // the whole picture already fits

		var spot = parseFloat(hero.getAttribute("data-pan"));
		if (isNaN(spot)) spot = 50;
		hero.scrollLeft = hero.scrollWidth * spot / 100 - hero.clientWidth / 2;

		var hint = document.createElement("p");
		hint.className = "pan-hint";
		hint.textContent = "← swipe to look around →";
		hint.setAttribute("aria-hidden", "true");
		document.body.appendChild(hint);

		var start = hero.scrollLeft;
		hero.addEventListener("scroll", function () {
			if (Math.abs(hero.scrollLeft - start) > 20) hint.remove();
		});
	});
})();
