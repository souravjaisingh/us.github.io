const desk = document.getElementById('desk');
const book = document.getElementById('book');
const openBtn = document.getElementById('openBtn');
const bookPages = document.getElementById('bookPages');
const pages = Array.from(document.querySelectorAll('.page-sheet'));
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageIndicator = document.getElementById('pageIndicator');
const envelope = document.getElementById('envelope');
const letter = document.getElementById('letter');
const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;
const isIOS = /iP(hone|ad|od)/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const useLiteMotion = isTouchDevice || isIOS;

let currentPage = 0;
let rustleAudio = {
	started: false,
	ctx: null,
	fxGain: null,
	rustleBuffer: null
};

if (useLiteMotion) {
	document.body.classList.add('touch-device');
}

function updatePageUI() {
	pages.forEach((page, index) => {
		page.classList.toggle('is-active', index === currentPage);
	});

	pageIndicator.textContent = `Page ${currentPage + 1} / ${pages.length}`;
	prevBtn.disabled = currentPage === 0;
	nextBtn.disabled = currentPage === pages.length - 1;
}

function openBook() {
	if (!book.classList.contains('book--closed')) return;
	if (useLiteMotion) {
		bookPages.classList.remove('hidden');
		book.classList.remove('book--closed', 'book--opening');
		book.classList.add('book--open');
		const cover = document.getElementById('cover');
		if (cover) {
			cover.classList.add('cover-fade-out');
			setTimeout(() => {
				cover.style.display = 'none';
			}, 280);
		}
		updatePageUI();
		return;
	}

	// Render pages immediately on open to prevent mobile blank paints before first scroll.
	bookPages.classList.remove('hidden');
	void book.offsetHeight;

	book.classList.remove('book--closed');
	book.classList.add('book--opening');
	if (useLiteMotion) {
		document.body.classList.add('touch-device');
	}

	setTimeout(() => {
		book.classList.remove('book--opening');
		book.classList.add('book--open');
		updatePageUI();
	}, 1050);
}

function gotoNextPage() {
	if (currentPage >= pages.length - 1) return;
	playRustle();
	if (useLiteMotion) {
		touchSwitchPage(currentPage + 1, 'next');
		return;
	}

	const current = pages[currentPage];
	const next = pages[currentPage + 1];

	next.classList.add('is-active');
	current.classList.add('turn-forward');

	setTimeout(() => {
		current.classList.remove('turn-forward', 'is-active');
		currentPage += 1;
		updatePageUI();
	}, 800);
}

function gotoPrevPage() {
	if (currentPage <= 0) return;
	playRustle();
	if (useLiteMotion) {
		touchSwitchPage(currentPage - 1, 'prev');
		return;
	}

	const current = pages[currentPage];
	const previous = pages[currentPage - 1];

	current.classList.remove('is-active');
	previous.classList.add('is-active', 'turn-backward');

	setTimeout(() => {
		previous.classList.remove('turn-backward');
		currentPage -= 1;
		updatePageUI();
	}, 800);
}

function touchSwitchPage(targetPage, direction) {
	if (targetPage < 0 || targetPage >= pages.length || targetPage === currentPage) return;

	const current = pages[currentPage];
	const target = pages[targetPage];
	const exitClass = direction === 'next' ? 'touch-exit-left' : 'touch-exit-right';
	const enterClass = direction === 'next' ? 'touch-enter-right' : 'touch-enter-left';

	target.classList.add('is-active', 'touch-enter', enterClass);
	current.classList.add('touch-exit', exitClass);

	setTimeout(() => {
		current.classList.remove('is-active', 'touch-exit', 'touch-exit-left', 'touch-exit-right');
		target.classList.remove('touch-enter', 'touch-enter-left', 'touch-enter-right');
		currentPage = targetPage;
		updatePageUI();
	}, 260);
}

function revealLetter() {
	playRustle(0.22);
	envelope.classList.add('is-open');
	setTimeout(() => {
		letter.classList.add('is-visible');
	}, 350);
}

function handleMouseLight(event) {
	const rect = desk.getBoundingClientRect();
	const x = event.clientX - rect.left;
	const y = event.clientY - rect.top;
	const centerX = rect.width / 2;
	const centerY = rect.height / 2;

	const shiftX = ((x - centerX) / centerX) * 14;
	const shiftY = ((y - centerY) / centerY) * 12;

	desk.style.setProperty('--shadow-x', `${shiftX.toFixed(1)}px`);
	desk.style.setProperty('--shadow-y', `${(16 + shiftY).toFixed(1)}px`);
}

function initRustleAudio() {
	if (rustleAudio.started) return;

	const AudioContext = window.AudioContext || window.webkitAudioContext;
	if (!AudioContext) return;

	const ctx = new AudioContext();
	const fxGain = ctx.createGain();
	fxGain.gain.value = 0.2;
	fxGain.connect(ctx.destination);

	const noiseLength = Math.floor(ctx.sampleRate * 0.55);
	const rustleBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
	const data = rustleBuffer.getChannelData(0);
	for (let i = 0; i < noiseLength; i += 1) {
		const white = Math.random() * 2 - 1;
		const envelope = 1 - i / noiseLength;
		data[i] = white * envelope;
	}

	rustleAudio = {
		started: true,
		ctx,
		fxGain,
		rustleBuffer
	};
}

function playRustle(duration = 0.32) {
	initRustleAudio();
	if (!rustleAudio.started || !rustleAudio.ctx || !rustleAudio.rustleBuffer) return;

	if (rustleAudio.ctx.state === 'suspended') {
		rustleAudio.ctx.resume();
	}

	const ctx = rustleAudio.ctx;
	const source = ctx.createBufferSource();
	const filter = ctx.createBiquadFilter();
	const env = ctx.createGain();
	const randomRate = 0.9 + Math.random() * 0.28;
	const randomCutoff = 650 + Math.random() * 800;
	const randomPeak = 0.11 + Math.random() * 0.08;
	const randomDuration = duration * (0.9 + Math.random() * 0.25);

	source.buffer = rustleAudio.rustleBuffer;
	source.playbackRate.value = randomRate;
	filter.type = 'highpass';
	filter.frequency.value = randomCutoff;
	env.gain.value = 0.0001;

	source.connect(filter);
	filter.connect(env);
	env.connect(rustleAudio.fxGain);

	const now = ctx.currentTime;
	env.gain.cancelScheduledValues(now);
	env.gain.exponentialRampToValueAtTime(randomPeak, now + 0.02);
	env.gain.exponentialRampToValueAtTime(0.0001, now + randomDuration);

	source.start(now);
	source.stop(now + randomDuration + 0.05);
}

openBtn.addEventListener('click', () => {
	openBook();
});

nextBtn.addEventListener('click', gotoNextPage);
prevBtn.addEventListener('click', gotoPrevPage);

document.querySelectorAll('[data-action="next"]').forEach((btn) => {
	btn.addEventListener('click', gotoNextPage);
});

envelope.addEventListener('click', revealLetter);
envelope.addEventListener('keydown', (event) => {
	if (event.key === 'Enter' || event.key === ' ') {
		event.preventDefault();
		revealLetter();
	}
});

desk.addEventListener('mousemove', handleMouseLight);

updatePageUI();
