"use client";

import { useState, useMemo } from "react";

export interface TimelineEvent {
  id: string;
  era: "creation" | "patriarchs" | "exodus" | "kingdom" | "exile" | "gospels" | "church";
  date: string;
  title: string;
  category: string;
  description: string;
  scripture: string;
}

export interface EraInfo {
  id: TimelineEvent["era"];
  label: string;
  color: string;
  period: string;
  summary: string;
}

export const BIBLICAL_ERAS: EraInfo[] = [
  {
    id: "creation",
    label: "Creation & Antediluvian",
    color: "#2e7d32",
    period: "Beginning - c. 2348 BC",
    summary: "From God's seven-day creation and Eden to the Fall, Patriarchs before the Flood, and Noah's Ark."
  },
  {
    id: "patriarchs",
    label: "Patriarchs",
    color: "#b08a2e",
    period: "c. 2166 - 1805 BC",
    summary: "God's everlasting covenant with Abraham, Isaac, Jacob, and Joseph's preservation of Israel in Egypt."
  },
  {
    id: "exodus",
    label: "Exodus & Wilderness",
    color: "#c25e2e",
    period: "c. 1446 - 1406 BC",
    summary: "The Passover, Red Sea deliverance, the Ten Commandments at Sinai, Sanctuary services, and 40 years of wandering."
  },
  {
    id: "kingdom",
    label: "United & Divided Kingdom",
    color: "#8a5a2b",
    period: "c. 1050 - 586 BC",
    summary: "Saul, David, and Solomon; Solomon's Temple; divided kingdoms of Israel and Judah; prophetic warnings."
  },
  {
    id: "exile",
    label: "Exile & Return",
    color: "#5c4033",
    period: "c. 605 - 400 BC",
    summary: "Babylonian captivity, Daniel's 2300-day prophetic visions, Cyrus's decree, Zerubbabel, Ezra, and Nehemiah rebuilding Jerusalem."
  },
  {
    id: "gospels",
    label: "Gospels & Ministry of Christ",
    color: "#163b2b",
    period: "c. 4 BC - 31 AD",
    summary: "Incarnation, baptism, preaching the Kingdom, Calvary, resurrection, and the Great Commission."
  },
  {
    id: "church",
    label: "Apostolic & Early Church",
    color: "#3f51b5",
    period: "c. 31 - 100 AD",
    summary: "Pentecost outpouring, missionary journeys of Paul, the Seven Churches, and Revelation of Jesus Christ on Patmos."
  }
];

export const TIMELINE_EVENTS: TimelineEvent[] = [
  // Era 1: Creation & Antediluvian
  {
    id: "ev-creation",
    era: "creation",
    date: "Creation Week",
    title: "Creation of the Heavens and the Earth",
    category: "Origins",
    description: "God speaks the universe into existence in six literal days and institutes the seventh-day Sabbath as an eternal memorial.",
    scripture: "Genesis 1:1 - 2:3"
  },
  {
    id: "ev-fall",
    era: "creation",
    date: "Antediluvian Era",
    title: "The Fall and the First Gospel Promise",
    category: "Covenant",
    description: "Temptation in Eden, the entrance of sin, and the Protoevangelium—the promise of the Seed who would crush the serpent's head.",
    scripture: "Genesis 3:15"
  },
  {
    id: "ev-enoch",
    era: "creation",
    date: "c. 3000 BC",
    title: "Translation of Enoch",
    category: "Prophecy",
    description: "Enoch walked with God for 300 years and was translated without seeing death, typifying the translated saints at the Second Coming.",
    scripture: "Genesis 5:24"
  },
  {
    id: "ev-flood",
    era: "creation",
    date: "c. 2348 BC",
    title: "The Great Worldwide Deluge",
    category: "Judgment",
    description: "Noah builds the ark by faith; eight souls are preserved through the waters of divine cleansing; the rainbow covenant is established.",
    scripture: "Genesis 7:11 - 9:17"
  },
  {
    id: "ev-babel",
    era: "creation",
    date: "c. 2242 BC",
    title: "The Tower of Babel",
    category: "Dispersal",
    description: "Human rebellion in Shinar; God confounds the single human language and scatters the nations across the face of the earth.",
    scripture: "Genesis 11:1-9"
  },

  // Era 2: Patriarchs
  {
    id: "ev-abraham-call",
    era: "patriarchs",
    date: "c. 2091 BC",
    title: "Call of Abram from Ur of the Chaldees",
    category: "Covenant",
    description: "God calls Abram to leave his homeland with the promise of a great nation through whom all families of the earth would be blessed.",
    scripture: "Genesis 12:1-3"
  },
  {
    id: "ev-moriah",
    era: "patriarchs",
    date: "c. 2054 BC",
    title: "The Offering on Mount Moriah",
    category: "Typology",
    description: "Abraham's supreme test of faith; Isaac willingly yields; Jehovah-Jireh provides the substitute ram, prefiguring Golgotha.",
    scripture: "Genesis 22:1-18"
  },
  {
    id: "ev-jacob-bethel",
    era: "patriarchs",
    date: "c. 1928 BC",
    title: "Jacob's Ladder & Night at Peniel",
    category: "Encounter",
    description: "Jacob witnesses the heavenly ladder linking earth to heaven; wrestles with the Angel of the Lord and receives the name Israel.",
    scripture: "Genesis 28:12, 32:28"
  },
  {
    id: "ev-joseph-egypt",
    era: "patriarchs",
    date: "c. 1876 BC",
    title: "Joseph Exalted in Egypt & Jacob's Migration",
    category: "Providence",
    description: "Joseph reveals God's sovereign providence ('God meant it for good') to preserve life during severe famine; Israel settles in Goshen.",
    scripture: "Genesis 45:5-8, 50:20"
  },

  // Era 3: Exodus & Wilderness
  {
    id: "ev-burning-bush",
    era: "exodus",
    date: "c. 1446 BC",
    title: "Moses & the Burning Bush at Mount Horeb",
    category: "Calling",
    description: "The Great 'I AM THAT I AM' reveals His name to Moses and commissions him to deliver the children of Israel from Egyptian bondage.",
    scripture: "Exodus 3:1-14"
  },
  {
    id: "ev-passover-redsea",
    era: "exodus",
    date: "c. 1446 BC (Abib 14)",
    title: "The Passover & Crossing of the Red Sea",
    category: "Deliverance",
    description: "The blood of the unblemished lamb shelters Israel; the miraculous parting of the Red Sea drowns Pharaoh's pursuing army.",
    scripture: "Exodus 12:13, 14:21-31"
  },
  {
    id: "ev-sinai-covenant",
    era: "exodus",
    date: "c. 1446 BC (Sivan)",
    title: "Giving of the Ten Commandments at Sinai",
    category: "Law",
    description: "Spoken by God's own voice and written with His finger on two tables of stone, the moral law stands as the eternal transcript of His character.",
    scripture: "Exodus 20:1-17, 31:18"
  },
  {
    id: "ev-sanctuary",
    era: "exodus",
    date: "c. 1445 BC",
    title: "Erection of the Earthly Sanctuary",
    category: "Sanctuary",
    description: "'Let them make Me a sanctuary, that I may dwell among them.' The tabernacle furniture, courtyard, and Day of Atonement reveal salvation.",
    scripture: "Exodus 25:8, Leviticus 16"
  },
  {
    id: "ev-jordan-crossing",
    era: "exodus",
    date: "c. 1406 BC",
    title: "Crossing the Jordan into Canaan",
    category: "Conquest",
    description: "Under Joshua's leadership, the ark of the covenant leads the way as the waters of the Jordan part; the walls of Jericho fall.",
    scripture: "Joshua 3:14-17, 6:20"
  },

  // Era 4: United & Divided Kingdom
  {
    id: "ev-david-king",
    era: "kingdom",
    date: "c. 1010 BC",
    title: "David Anointed King of Israel & Jerusalem Capital",
    category: "Kingship",
    description: "David reigns over Judah then all Israel; captures Zion; receives the Davidic covenant pointing forward to the eternal reign of Christ.",
    scripture: "2 Samuel 5:1-10, 7:12-16"
  },
  {
    id: "ev-solomon-temple",
    era: "kingdom",
    date: "c. 959 BC",
    title: "Dedication of Solomon's Temple in Jerusalem",
    category: "Worship",
    description: "The glorious first temple is dedicated; the Shekinah glory descends and fills the holy house so priests cannot stand to minister.",
    scripture: "1 Kings 8:10-11, 2 Chronicles 7:1"
  },
  {
    id: "ev-carmel-elijah",
    era: "kingdom",
    date: "c. 860 BC",
    title: "Elijah's Contest on Mount Carmel",
    category: "Reformation",
    description: "'How long halt ye between two opinions?' Fire falls from heaven to consume the sacrifice; the people cry: 'The LORD, He is the God!'",
    scripture: "1 Kings 18:21-39"
  },
  {
    id: "ev-isaiah-prophecy",
    era: "kingdom",
    date: "c. 740 - 690 BC",
    title: "Isaiah's Messianic Visions",
    category: "Prophecy",
    description: "Isaiah sees the Lord high and lifted up; writes vivid prophecies of the Suffering Servant, Immanuel, and the New Earth.",
    scripture: "Isaiah 6:1-8, 9:6, 53:1-12"
  },
  {
    id: "ev-fall-samaria",
    era: "kingdom",
    date: "722 BC",
    title: "Fall of Samaria & Northern Kingdom Exile",
    category: "Judgment",
    description: "Sargon II and the Assyrian Empire conquer the northern 10 tribes of Israel following persistent idolatry.",
    scripture: "2 Kings 17:6-23"
  },

  // Era 5: Exile & Return
  {
    id: "ev-babylon-siege",
    era: "exile",
    date: "605 - 586 BC",
    title: "Babylonian Captivity & Destruction of Jerusalem",
    category: "Exile",
    description: "Nebuchadnezzar takes Daniel and companions in 605 BC; temple destroyed and city burned in 586 BC during the reign of Zedekiah.",
    scripture: "2 Kings 25:1-11, Daniel 1:1-4"
  },
  {
    id: "ev-daniel-visions",
    era: "exile",
    date: "c. 538 BC",
    title: "Daniel's Prophetic Visions of World Empires & 2300 Days",
    category: "Apocalyptic",
    description: "The 70-week prophecy pointing to Messiah the Prince, the metal image of kingdoms, and the 2300 evenings and mornings of Daniel 8:14.",
    scripture: "Daniel 8:14, 9:24-27"
  },
  {
    id: "ev-cyrus-decree",
    era: "exile",
    date: "538 BC",
    title: "Decree of Cyrus & First Return under Zerubbabel",
    category: "Restoration",
    description: "Cyrus of Persia issues a royal edict permitting the Jews to return to Jerusalem and rebuild the house of Jehovah.",
    scripture: "Ezra 1:1-4, 2 Chronicles 36:22-23"
  },
  {
    id: "ev-artaxerxes-decree",
    era: "exile",
    date: "457 BC",
    title: "Decree of Artaxerxes to Restore and Build Jerusalem",
    category: "Prophecy",
    description: "The foundational starting date for both the 70 weeks (490 years) and 2300 days/years prophetic timeline leading to 1844.",
    scripture: "Ezra 7:11-26, Daniel 9:25"
  },
  {
    id: "ev-nehemiah-walls",
    era: "exile",
    date: "444 BC",
    title: "Nehemiah Rebuilds the Walls of Jerusalem",
    category: "Restoration",
    description: "Working with trowel in one hand and weapon in the other, the faithful remnant rebuilds the fortified walls in just 52 days.",
    scripture: "Nehemiah 4:17, 6:15"
  },

  // Era 6: Gospels & Ministry of Christ
  {
    id: "ev-nativity",
    era: "gospels",
    date: "c. 4 BC",
    title: "The Incarnation & Nativity in Bethlehem",
    category: "Messiah",
    description: "'The Word became flesh and dwelt among us.' Angels announce good tidings of great joy to shepherds keeping watch by night.",
    scripture: "Luke 2:8-14, John 1:14"
  },
  {
    id: "ev-baptism-christ",
    era: "gospels",
    date: "27 AD (Autumn)",
    title: "Baptism of Jesus & Anointing by the Spirit",
    category: "Ministry",
    description: "Jesus baptized by John in the Jordan; heavenly Father's voice confirms 'This is My beloved Son'; marks start of the 70th week of Daniel 9.",
    scripture: "Matthew 3:13-17, Luke 3:21-23"
  },
  {
    id: "ev-sermon-mount",
    era: "gospels",
    date: "c. 28 AD",
    title: "The Sermon on the Mount",
    category: "Teaching",
    description: "Christ delivers the constitution of the Kingdom of Heaven—the Beatitudes, spiritual depth of the Law, and the Golden Rule.",
    scripture: "Matthew 5 - 7"
  },
  {
    id: "ev-calvary",
    era: "gospels",
    date: "31 AD (Nisan 14)",
    title: "The Crucifixion at Golgotha & Substitutionary Atonement",
    category: "Atonement",
    description: "Christ our Passover sacrificed for us; 'It is finished!'; the veil of the temple torn in two from top to bottom.",
    scripture: "Matthew 27:45-54, John 19:30"
  },
  {
    id: "ev-resurrection",
    era: "gospels",
    date: "31 AD (First Day)",
    title: "The Glorious Resurrection & Great Commission",
    category: "Victory",
    description: "'He is not here: for He is risen!' Christ triumphs over death and the grave; commissions disciples to take the gospel to all nations.",
    scripture: "Matthew 28:1-20, Luke 24:1-7"
  },
  {
    id: "ev-ascension",
    era: "gospels",
    date: "31 AD (Day 40)",
    title: "Ascension of Christ to the Heavenly Sanctuary",
    category: "Ascension",
    description: "Jesus ascends from the Mount of Olives into the clouds; two angels promise His visible, personal return in like manner.",
    scripture: "Acts 1:9-11, Hebrews 8:1-2"
  },

  // Era 7: Apostolic & Early Church
  {
    id: "ev-pentecost",
    era: "church",
    date: "31 AD (Day of Pentecost)",
    title: "The Outpouring of the Holy Spirit (Early Rain)",
    category: "Holy Spirit",
    description: "Tongues of fire, sound of mighty rushing wind; 3,000 souls baptized in one day as the Christian church is powerfully launched.",
    scripture: "Acts 2:1-41"
  },
  {
    id: "ev-stephen-stoning",
    era: "church",
    date: "34 AD",
    title: "Martyrdom of Stephen & End of 70 Weeks",
    category: "Transition",
    description: "Stephen witnesses Christ standing at the right hand of God; persecution scatters believers and opens gospel mission to the Gentiles.",
    scripture: "Acts 7:54-60, 8:1-4, Daniel 9:24"
  },
  {
    id: "ev-paul-conversion",
    era: "church",
    date: "c. 35 AD",
    title: "Conversion of Saul on the Damascus Road",
    category: "Apostle",
    description: "Saul blinded by the glory of the risen Lord; becomes Paul, apostle to the Gentiles, taking the gospel throughout the Greco-Roman world.",
    scripture: "Acts 9:1-19"
  },
  {
    id: "ev-council-jerusalem",
    era: "church",
    date: "c. 49 AD",
    title: "The Jerusalem Council on Salvation by Grace",
    category: "Theology",
    description: "Apostles and elders gather under Holy Spirit guidance; confirm that Gentile converts are saved solely by grace through faith in Christ.",
    scripture: "Acts 15:1-29"
  },
  {
    id: "ev-revelation-patmos",
    era: "church",
    date: "c. 95 AD",
    title: "John's Apocalypse on the Isle of Patmos",
    category: "Apocalypse",
    description: "The Revelation of Jesus Christ; visions of the Seven Churches, Seven Seals, Three Angels' Messages, and the New Jerusalem.",
    scripture: "Revelation 1:9-19, 14:6-12, 21:1-5"
  }
];

interface BibleTimelineProps {
  onSelectScripture?: (reference: string) => void;
}

export default function BibleTimeline({ onSelectScripture }: BibleTimelineProps) {
  const [selectedEra, setSelectedEra] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activePreview, setActivePreview] = useState<{ reference: string; text?: string; loading?: boolean } | null>(null);

  const filteredEvents = useMemo(() => {
    return TIMELINE_EVENTS.filter((ev) => {
      const matchesEra = selectedEra === "all" || ev.era === selectedEra;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q) ||
        ev.date.toLowerCase().includes(q) ||
        ev.scripture.toLowerCase().includes(q);
      return matchesEra && matchesQuery;
    });
  }, [selectedEra, searchQuery]);

  const handleScriptureClick = async (ref: string) => {
    // If parent supplied a selection callback, trigger it
    if (onSelectScripture) {
      onSelectScripture(ref);
    }
    // Also preview in modal/timeline view
    const primaryRef = ref.split(",")[0].trim().split("-")[0].trim();
    setActivePreview({ reference: ref, loading: true });
    try {
      const match = primaryRef.match(/^(\d?\s?[A-Za-z]+)\s+(\d+)(?::(\d+))?/);
      if (match) {
        const book = match[1].trim();
        const chapter = match[2];
        const verse = match[3] || "1";
        const res = await fetch(`/api/bible?action=verse&book=${encodeURIComponent(book)}&chapter=${chapter}&verse=${verse}`);
        if (res.ok) {
          const data = await res.json();
          setActivePreview({ reference: data.reference || ref, text: data.text });
          return;
        }
      }
      setActivePreview({ reference: ref, text: `Scripture text for ${ref} can be read in the Scripture Reader tab.` });
    } catch {
      setActivePreview({ reference: ref, text: `Scripture text for ${ref} can be read in the Scripture Reader tab.` });
    }
  };

  return (
    <div className="bible-timeline-container">
      {/* Era Selector Ribbon */}
      <div className="timeline-era-ribbon" role="tablist" aria-label="Biblical Eras">
        <button
          type="button"
          className={`timeline-era-pill ${selectedEra === "all" ? "active" : ""}`}
          onClick={() => setSelectedEra("all")}
        >
          All Eras ({TIMELINE_EVENTS.length})
        </button>
        {BIBLICAL_ERAS.map((era) => {
          const count = TIMELINE_EVENTS.filter((e) => e.era === era.id).length;
          return (
            <button
              key={era.id}
              type="button"
              className={`timeline-era-pill ${selectedEra === era.id ? "active" : ""}`}
              onClick={() => setSelectedEra(era.id)}
              style={
                selectedEra === era.id
                  ? { backgroundColor: era.color, borderColor: era.color, color: "#fff" }
                  : undefined
              }
            >
              <span className="era-pill-dot" style={{ backgroundColor: era.color }} />
              {era.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Search & Era Summary */}
      <div className="timeline-toolbar">
        <div className="timeline-search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search events, dates, characters, or scripture..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="timeline-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => setSearchQuery("")}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Selected Era Summary Card */}
      {selectedEra !== "all" && (() => {
        const era = BIBLICAL_ERAS.find((e) => e.id === selectedEra);
        if (!era) return null;
        return (
          <div className="timeline-era-summary-card" style={{ borderLeftColor: era.color }}>
            <div className="summary-title-row">
              <h4>{era.label}</h4>
              <span className="era-period-badge">{era.period}</span>
            </div>
            <p>{era.summary}</p>
          </div>
        );
      })()}

      {/* Active Scripture Preview Toast / Box */}
      {activePreview && (
        <div className="timeline-preview-card">
          <div className="preview-header">
            <span className="preview-title">📖 {activePreview.reference}</span>
            <button
              type="button"
              className="preview-close"
              onClick={() => setActivePreview(null)}
            >
              ✕
            </button>
          </div>
          <div className="preview-body">
            {activePreview.loading ? (
              <span className="preview-loading">Fetching verse text...</span>
            ) : (
              <p className="preview-text">"{activePreview.text}"</p>
            )}
          </div>
        </div>
      )}

      {/* Timeline Stream */}
      <div className="timeline-stream">
        {filteredEvents.length === 0 ? (
          <div className="timeline-empty">
            <p>No biblical timeline events matched your filter.</p>
          </div>
        ) : (
          filteredEvents.map((event, idx) => {
            const era = BIBLICAL_ERAS.find((e) => e.id === event.era);
            return (
              <div key={event.id} className="timeline-event-card">
                <div className="timeline-node">
                  <div
                    className="timeline-dot"
                    style={{ backgroundColor: era?.color || "#163b2b" }}
                  />
                  {idx < filteredEvents.length - 1 && <div className="timeline-line" />}
                </div>

                <div className="timeline-card-content">
                  <div className="timeline-event-meta">
                    <span
                      className="timeline-badge-era"
                      style={{
                        backgroundColor: `${era?.color || "#163b2b"}18`,
                        color: era?.color || "#163b2b",
                        borderColor: `${era?.color || "#163b2b"}40`,
                      }}
                    >
                      {era?.label}
                    </span>
                    <span className="timeline-event-date">{event.date}</span>
                    <span className="timeline-badge-category">{event.category}</span>
                  </div>

                  <h3 className="timeline-event-title">{event.title}</h3>
                  <p className="timeline-event-desc">{event.description}</p>

                  <div className="timeline-event-footer">
                    <button
                      type="button"
                      className="timeline-scripture-btn"
                      onClick={() => handleScriptureClick(event.scripture)}
                      title="Click to preview or jump to verse"
                    >
                      📜 {event.scripture}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
