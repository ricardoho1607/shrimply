'use strict';

function commission(amount, tier = 1) {
  const direct = Math.floor(amount / 4);
  if (tier === 2) return Math.floor(amount / 10);
  if (tier === 3) return Math.floor(direct / 10);
  return direct;
}

module.exports = { commission };
