/**
 * Return API liveness metadata.
 */
function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'geoassist-api',
    timestamp: new Date().toISOString(),
  });
}

module.exports = { getHealth };
