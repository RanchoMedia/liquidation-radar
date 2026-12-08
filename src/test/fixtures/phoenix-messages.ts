// Real messages captured from wss://perp-api.phoenix.trade/v1/ws, unedited.

/** Reply to the marketStatsV2 subscribe request. */
export const SUBSCRIBED =
  '{"channel":"subscriptionStatus","status":"subscribed","subscription":{"channel":"marketStatsV2","symbols":["SOL","BTC","ETH"]},"clientId":"4879d953-5aa2-4802-adf5-f1dd2f462a38"}';

/** One marketStatsV2 update for SOL, BTC and ETH. */
export const MARKET_STATS =
  '{"channel":"marketStatsV2","symbols":["BTC","ETH","SOL"],"slot":478782331,"slotIndex":510,"stats":[{"cumulativeFundingQuoteLotsPerBaseLot":"80383","symbol":"BTC","timestamp":1796688189,"openInterest":181.7481,"markPrice":47446.0,"midPrice":47433.0,"oraclePrice":47448.0,"oraclePriceSlot":478782326,"markPriceSlot":478782326,"prevDayMarkPrice":46436.0,"dayVolumeUsd":14945754.153500004,"dayVolumeBase":314.98149999999833,"currentFundingRate":0.0012634948737043751,"eightHourFundingRate":0.010107958989635001,"annualizedFundingRate":11.068215093650325},{"cumulativeFundingQuoteLotsPerBaseLot":"-19149","symbol":"ETH","timestamp":1796688189,"openInterest":4104.539,"markPrice":1443.0,"midPrice":1442.65,"oraclePrice":1443.4,"oraclePriceSlot":478782326,"markPriceSlot":478782326,"prevDayMarkPrice":1429.8,"dayVolumeUsd":1515091.6179999965,"dayVolumeBase":1032.1599999999905,"currentFundingRate":0.0012474012474012475,"eightHourFundingRate":0.00997920997920998,"annualizedFundingRate":10.927234927234927},{"cumulativeFundingQuoteLotsPerBaseLot":"52226","symbol":"SOL","timestamp":1796688189,"openInterest":41556.31,"markPrice":59.08,"midPrice":59.085,"oraclePrice":59.07,"oraclePriceSlot":478782326,"markPriceSlot":478782329,"prevDayMarkPrice":61.14,"dayVolumeUsd":7131401.242699999,"dayVolumeBase":117440.33000000009,"currentFundingRate":0.0011848341232227487,"eightHourFundingRate":0.00947867298578199,"annualizedFundingRate":10.379146919431278}]}';

/** An update from a different channel ("market"), which the app does not use. */
export const OTHER_CHANNEL =
  '{"channel":"market","symbol":"SOL","dayNtlVlm":7131401.242699999,"prevDayPx":61.14,"markPx":59.08,"midPx":59.085,"funding":0.0011848341232227487,"openInterest":41556.31,"oraclePx":59.07}';
