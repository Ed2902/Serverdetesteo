const winston = require('winston')

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
})

const requestLogger = (req, res, next) => {
  logger.info({
    method: req.method,
    url: req.url,
    time: new Date().toISOString(),
  })
  next()
}

module.exports = requestLogger
