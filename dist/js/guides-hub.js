(function () {
  function initGuidesFilter() {
    var inp = document.getElementById('guides-filter-input');
    var grid = document.getElementById('guides-cards-grid');
    var status = document.getElementById('guides-filter-status');
    if (!inp || !grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-guide-card]'));
    var total = cards.length;
    var noun = location.pathname === '/guides/' ? 'workspaces' : 'guides';
    function update() {
      var q = (inp.value || '').toLowerCase().trim();
      var shown = 0;
      for (var i = 0; i < cards.length; i++) {
        var hay = cards[i].getAttribute('data-search') || '';
        var ok = !q || hay.indexOf(q) !== -1;
        cards[i].style.display = ok ? '' : 'none';
        if (ok) shown++;
      }
      if (status) status.textContent = 'Showing ' + shown + ' of ' + total + ' ' + noun;
    }
    inp.addEventListener('input', update);
    inp.addEventListener('change', update);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGuidesFilter);
  } else {
    initGuidesFilter();
  }
})();
