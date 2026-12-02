// MarketLens - the team page (team.html)
// The people live in data/team.json. To add someone, add one more { ... } block there.

var peopleBox = document.getElementById("people");
var errorBox = document.getElementById("team-error");

fetch("data/team.json")
  .then(function (response) {
    if (!response.ok) { throw new Error("HTTP " + response.status + ": data/team.json was not found"); }
    return response.text();
  })
  .then(function (text) {
    var people;
    try {
      people = JSON.parse(text);
    } catch (e) {
      throw new Error("data/team.json has a typing mistake (often a missing or extra comma): " + e.message);
    }
    people.forEach(function (p) { peopleBox.appendChild(makeCard(p)); });
  })
  .catch(function (error) {
    errorBox.hidden = false;
    document.getElementById("team-reason").textContent = error.message;
  });

// One glass card per person
function makeCard(p) {
  var card = document.createElement("article");
  card.className = "glass person reveal show";

  var avatar = document.createElement("div");
  avatar.className = "avatar";
  if (p.photo) {
    var img = document.createElement("img");
    img.src = p.photo;
    img.alt = p.name || "";
    avatar.appendChild(img);
  } else {
    avatar.textContent = initials(p.name || "?");
  }
  card.appendChild(avatar);

  addText(card, "h3", "", p.name);
  addText(card, "p", "role", p.role);
  addText(card, "p", "bio", p.bio);

  var links = document.createElement("div");
  links.className = "person-links";
  addLink(links, "LinkedIn", p.linkedin);
  addLink(links, "GitHub", p.github);
  if (p.email) { addLink(links, "Email", "mailto:" + p.email); }
  if (links.children.length > 0) { card.appendChild(links); }

  return card;
}

function addText(parent, tag, className, text) {
  if (!text) { return; }
  var el = document.createElement(tag);
  if (className) { el.className = className; }
  el.textContent = text;
  parent.appendChild(el);
}

function addLink(parent, label, url) {
  if (!url) { return; }
  var a = document.createElement("a");
  a.href = url;
  a.textContent = label + " ↗";
  a.target = "_blank";
  a.rel = "noopener";
  parent.appendChild(a);
}

// "Molood Beykzadeh" -> "MB"
function initials(name) {
  return name.split(" ").filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join("");
}