/** One list for both sides: what the page and the server must refuse, and what they must accept. */
module.exports = {
  bad: [['phone', '123'], ['phone', '01900000000'], ['phone', '0100000000'], ['fatherId', '12'], ['fatherId', '19001010000001'], ['motherId', '32000000000001'],
    ['motherId', '2900101000000x'], ['brideId', '99001010000001'], ['area', ''], ['size', ''], ['size', 0], ['size', 31], ['size', 2.5], ['size', 'ستة'],
    ['income', 'كثير'], ['income', '-']],
  good: [['phone', ''], ['phone', '01500000000'], ['fatherId', ''], ['fatherId', '29001010000001'], ['motherId', '32000000000000'], ['size', 1], ['size', 30],
    ['income', ''], ['income', -250], ['income', 0]]
};
