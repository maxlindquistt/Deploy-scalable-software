const form = document.getElementById('report-form')
const status = document.getElementById('report-status')
const list = document.getElementById('report-list')
const count = document.getElementById('report-count')

async function loadReports() {
  const res = await fetch('/api/reports')
  const reports = await res.json()

  list.replaceChildren(
    ...reports.map((report) => {
      const li = document.createElement('li')
      li.textContent = report.message ? `${report.cloud} — ${report.message}` : report.cloud
      return li
    }),
  )
}

async function loadCount() {
  const res = await fetch('/api/reports/count')
  const body = await res.json()

  count.textContent = `${body.count} report${body.count === 1 ? '' : 's'} so far`
}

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
    loadReports()
    loadCount()
  } else {
    const body = await res.json()
    status.textContent = `Error: ${body.error}`
  }
})

loadReports()
loadCount()
