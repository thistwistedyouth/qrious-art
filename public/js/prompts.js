/* The daily prompts. One shows each day, in order, then the list starts again.
   AJ: these are starter prompts. Change, add or delete lines to make them yours.
   Keep each one inside "quotes" with a comma at the end. */
(function () {
  "use strict";
  var QA = window.QA = window.QA || {};

  QA.PROMPTS = [
    "A face lit from one side by a candle",
    "Someone you know, drawn from memory",
    "An animal that has never existed",
    "Your hand holding something small",
    "A door, and what is behind it",
    "The same face: happy, then furious",
    "A creature that lives inside a teacup",
    "Three eggs with the light coming from the left",
    "A person made only of straight lines",
    "What the wind would look like if you could see it",
    "An eye, as big as the whole page",
    "A character who is late for something",
    "Your shoes, exactly as they are right now",
    "A tree that grows something that isn't fruit",
    "Someone asleep in a strange place",
    "A crumpled piece of paper and its shadow",
    "A portrait where the hair is the main event",
    "The view from a window you have never looked through",
    "A hero and their very small sidekick",
    "A glass of water, with every highlight you can find",
    "Two people who have just heard a secret",
    "A machine that makes clouds",
    "Your favourite food, drawn as a character",
    "A face seen from below",
    "A ball, a box and a cone, shaded as if under one lamp",
    "A sea creature wearing something unexpected",
    "The inside of a pocket",
    "A person laughing so hard they can't stand up",
    "A house built for someone ten centimetres tall",
    "A draped cloth over a chair",
    "A dragon the size of a mouse",
    "A self-portrait using only three colours",
    "What your creature would look like the moment it hatches",
    "A street at night with one light on",
    "Someone concentrating very hard",
    "An object from your desk, drawn without lifting the pencil",
    "A crowd where everyone looks different",
    "A bird's wing, feather by feather",
    "A planet and the people who live on it",
    "The last thing that made you smile"
  ];

  // Which prompt belongs to a date (changes at midnight on the visitor's device).
  QA.promptIndex = function (date) {
    var d = date || new Date();
    var day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return ((day % QA.PROMPTS.length) + QA.PROMPTS.length) % QA.PROMPTS.length;
  };
})();
