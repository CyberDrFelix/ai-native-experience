const film = document.querySelector('video');
document.querySelector('[href="#film"]').addEventListener('click', () => {
  setTimeout(() => film.focus({ preventScroll: true }), 400);
});
