;(function () {
  'use strict'

  const main = document.querySelector('.is-home main')
  const hero = main.querySelector('.home-hero')
  const tabs = main.querySelector('.home-tabs')

  if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) lightCells()
  rotateTabs()

  // The cell of the grid under the pointer lights up, and fades again
  function lightCells () {
    const cells = hero.querySelector('.home-cells')
    let last

    main.addEventListener('pointermove', ({ clientX, clientY }) => {
      const box = hero.getBoundingClientRect()
      if (clientY < box.top || clientY > box.bottom) return
      const x = Math.floor((clientX - box.left - box.width / 2) / 15) * 15
      const y = Math.floor((clientY - box.top) / 25) * 25
      if (last === `${x} ${y}`) return
      last = `${x} ${y}`

      const cell = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
      const shape = { x, y, width: 15, height: 25, rx: 7.5 }
      Object.entries(shape).forEach(([name, value]) => cell.setAttribute(name, value))
      cell.addEventListener('animationend', () => cell.remove())
      cells.appendChild(cell)
    })
  }

  // The views of Axoniq Clarity change by themselves, and the one that the reader picks stays longer
  function rotateTabs () {
    const panel = (tab) => document.getElementById(tab.getAttribute('aria-controls'))
    const all = Array.from(tabs.querySelectorAll('[role="tab"]'))
    // A tab that holds other tabs gives way to those
    const tour = all.filter((tab) => !panel(tab).querySelector('[role="tab"]'))

    function select (tab) {
      Array.from(tab.parentElement.children).forEach((other) => {
        const selected = other === tab
        other.setAttribute('aria-selected', selected)
        other.tabIndex = selected ? 0 : -1
        panel(other).classList.toggle('is-shown', selected)
      })
    }

    function show (tab, stay) {
      const outer = tab.closest('[role="tabpanel"]')
      if (outer) select(document.getElementById(outer.getAttribute('aria-labelledby')))
      select(tab)

      // The line under the tab (home.css) takes the time that the view stays
      all.forEach((other) => other.classList.remove('is-now'))
      tabs.style.setProperty('--stay', stay)
      tabs.getBoundingClientRect() // starts the line again, also under the same tab
      const now = panel(tab).querySelector('[aria-selected="true"]') || tab
      now.classList.add('is-now')
    }

    tabs.addEventListener('animationend', ({ target }) => show(tour[(tour.indexOf(target) + 1) % tour.length], '3s'))
    tabs.addEventListener('click', ({ target }) => {
      const tab = target.closest('[role="tab"]')
      if (tab) show(tab, '10s')
    })
    tabs.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (!step) return
      e.preventDefault()
      const row = Array.from(e.target.parentElement.children)
      const tab = row[(row.indexOf(e.target) + step + row.length) % row.length]
      show(tab, '10s')
      tab.focus()
    })
    show(all[0], '3s')
  }
})()
