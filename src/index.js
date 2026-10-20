import { createApp } from './server.js'

const PORT = process.env.PORT ?? 3000

const app = createApp()
const server = app.listen(PORT, () => {
    console.log(`Cloudbook listening on http://localhost:${PORT}`)
})

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use`)
        process.exit(1)
    }
    throw err
})

function shutdown(signal) {
    console.log(`Received ${signal}, shutting down`)
    setTimeout(() => {
        console.warn('Forced exit after timeout')
        process.exit(1)
    }, 5000).unref()
    server.close(() => process.exit(0))
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))