/* voice section 2026-12-04: 互斥播放 + playing 状态 */
(function () {
  var rows = document.querySelectorAll('.voice-row');
  var current = null, currentRow = null;
  function stop() {
    if (current) { current.pause(); current.currentTime = 0; }
    if (currentRow) currentRow.classList.remove('playing');
    current = null; currentRow = null;
  }
  rows.forEach(function (row) {
    var audio = new Audio(row.dataset.src);
    audio.preload = 'none';
    row.addEventListener('click', function () {
      if (current !== audio) stop();
      if (audio.paused) {
        audio.play();
        row.classList.add('playing');
        current = audio; currentRow = row;
      } else {
        stop();
      }
    });
    audio.addEventListener('ended', function () {
      row.classList.remove('playing');
      if (current === audio) { current = null; currentRow = null; }
    });
  });
})();
