for (const film of document.querySelectorAll('video')) {
  const title = film.closest('figure').querySelector('h3').textContent
  const play = document.createElement('button')
  play.className = 'play'
  play.setAttribute('aria-label', 'Play ' + title)
  const cover = document.createElement('img')
  cover.src = film.poster
  cover.alt = ''
  play.append(cover)
  film.before(play)
  film.hidden = true
  play.onclick = async () => {
    film.hidden = false
    play.hidden = true
    try {
      await film.play()
      film.focus({preventScroll: true})
    } catch {
      film.hidden = true
      play.hidden = false
      play.focus({preventScroll: true})
    }
  }
  film.onplay = () => {
    for (const other of document.querySelectorAll('video')) {
      if (other !== film) other.pause()
    }
  }
}
