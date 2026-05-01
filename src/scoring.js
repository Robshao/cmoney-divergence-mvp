export function mean(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function standardDeviation(values) {
  const avg = mean(values);
  const variance = mean(values.map((value) => (value - avg) ** 2));
  return Math.sqrt(variance) || 1;
}

export function zScore(value, values) {
  return (value - mean(values)) / standardDeviation(values);
}

export function scoreStocks(stocks) {
  const flowValues = stocks.map((stock) => stock.institutionalNetBuy);
  const sentimentValues = stocks.map((stock) => stock.retailSentiment);

  return stocks
    .map((stock) => {
      const flowZ = zScore(stock.institutionalNetBuy, flowValues);
      const sentimentZ = zScore(stock.retailSentiment, sentimentValues);
      const divergenceScore = flowZ - sentimentZ;
      const alertType =
        sentimentZ > 0.5 && flowZ < -0.5
          ? "retailBull"
          : sentimentZ < -0.5 && flowZ > 0.5
            ? "retailBear"
            : "watch";

      return {
        ...stock,
        flowZ,
        sentimentZ,
        divergenceScore,
        alertType,
        isAlert: Math.abs(divergenceScore) > 1.5,
      };
    })
    .sort((a, b) => Math.abs(b.divergenceScore) - Math.abs(a.divergenceScore));
}

export function summarizeBacktest(rows) {
  const totalSignals = rows.reduce((sum, row) => sum + row.signals, 0);
  const weightedFiveDay =
    rows.reduce((sum, row) => sum + row.signals * row.fiveDayAlpha, 0) / totalSignals;
  const weightedTenDay =
    rows.reduce((sum, row) => sum + row.signals * row.tenDayAlpha, 0) / totalSignals;

  return { totalSignals, weightedFiveDay, weightedTenDay };
}
