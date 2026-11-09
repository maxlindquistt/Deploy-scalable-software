const form = document.getElementById('report-form')
const status = document.getElementById('report-status')

form.addEventListener('submit', async (event) => {
  event.preventDefault()

  const data = Object.fromEntries(new FormData(form))

  const res = await fetch('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  if (res.ok) {
    status.textContent = 'Thanks for the report!'
    form.reset()
  } else {
    const body = await res.json()
    status.textContent = `Error: ${body.error}`
  }
})
