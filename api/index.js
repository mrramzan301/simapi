const axios = require('axios');
const cheerio = require('cheerio');

async function fetchDetails(inputQuery) {
  const url = 'https://paksimdatabases.com/numberDetails.php';

  const headers = {
    'accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
    'accept-language': 'en-US',
    'content-type': 'application/x-www-form-urlencoded',
    'origin': 'https://paksimdatabases.com',
    'referer': 'https://paksimdatabases.com/',
    'user-agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Mobile Safari/537.36'
  };

  const body = new URLSearchParams({
    'numberCnic': inputQuery,
    'searchNumber': ''
  });

  try {
    const response = await axios.post(url, body.toString(), { headers, timeout: 8000 });
    const html = response.data;
    const $ = cheerio.load(html);
    const results = [];

    $('table tr').each((index, element) => {
      const tds = $(element).find('td');

      if (tds.length >= 4) {
        const mobile = $(tds[0]).text().trim();
        const name = $(tds[1]).text().trim();
        const cnic = $(tds[2]).text().trim();
        const address = $(tds[3]).text().trim();
        const extra = tds.length >= 5 ? $(tds[4]).text().trim() : '';

        if (mobile && cnic) {
          results.push({
            mobile,
            name,
            cnic,
            address,
            ...(extra && { statusOrNetwork: extra })
          });
        }
      }
    });

    return results;
  } catch (error) {
    console.error('Fetch Error:', error.message);
    return [];
  }
}

module.exports = async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // URL query parameter (?q=xxx ya ?search=xxx) ya POST JSON body
  const query = req.query.q || req.query.search || (req.body && req.body.q);

  if (!query) {
    return res.status(400).json({
      status: false,
      message: 'Query parameter "q" or "search" is required.'
    });
  }

  // Input sanitize karna (spaces aur dashes khatam karna)
  const cleanQuery = String(query).replace(/[^0-9]/g, '').trim();

  const data = await fetchDetails(cleanQuery);

  return res.status(200).json({
    status: true,
    count: data.length,
    query: cleanQuery,
    data: data
  });
};
