exports.getAwarenessPage = (req, res) => {
  const facts = [
    "E-waste often contains lead, mercury, and cadmium, which can contaminate soil and water.",
    "Recovering metals from old electronics reduces the need for mining new raw materials.",
    "Recycling one million laptops can save energy equivalent to the annual electricity use of thousands of homes.",
    "Batteries should never be mixed with regular trash because they can leak toxic chemicals.",
  ];

  const tips = [
    "Repair first: if the device can be fixed, extend its life before recycling.",
    "Reuse next: donate working electronics to schools or NGOs.",
    "Recycle last: submit non-repairable devices through verified channels.",
  ];

  res.render("awareness", { facts, tips });
};
