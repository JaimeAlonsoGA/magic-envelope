import type { Pages } from "./types";

export const en: Pages = {
  event: {
    words: [
      "You're invited to [event]. Doors at 7, we start at 7:30 sharp, and there's a drink afterwards. Tell us if you're coming so we know how many chairs to put out.",
      "{name}, we're keeping a seat for you at [event]. The programme is below. If you can't make it, say no and we'll pass the seat on.",
      "One evening, three speakers, no slides longer than ten minutes. [Event], on [day], at [place]. Bring someone who'd enjoy it.",
    ],
    qa: [
      ["How far ahead should I send an event invitation?", "Two to three weeks for an evening event, six to eight if people have to travel. Send the same link again two days before: it always shows the latest version."],
      ["Can I check people in at the door?", "Add a QR block that points to your list or ticket page and guests can show it on their phone. Magic Envelope doesn't sell tickets or scan them."],
    ],
  },
  launch: {
    words: [
      "{name}, you're on the list. [Product] opens on [day], and this link works before anyone else's.",
      "Two years, four prototypes and one very patient team. [Product] is ready, and we'd like you to be among the first to try it.",
      "It comes out on Friday. You get it on Thursday. [Link]",
    ],
    qa: [
      ["How do I make a launch invitation feel exclusive?", "Invite by name. Each person's envelope is addressed to them, so it reads as a place on a list and not as a mailing. A countdown and a single link do the rest."],
      ["Should a launch invitation include the price?", "Usually not. Say what it is, when it opens and what being early gives them. Price belongs on the page the link leads to."],
    ],
  },
  letter: {
    words: [
      "I've started this letter four times. This is the version without the jokes.",
      "I'm not writing because anything has happened. I'm writing because nothing has, and I wanted you to know I think of you anyway.",
      "By the time you read this I'll be on the train. Here is what I didn't manage to say at the door.",
    ],
    qa: [
      ["How long should a letter be?", "As long as it has something to say. There is no limit here, and half a page that is true beats three that are polite."],
      ["Can I send the same letter to several people?", "Yes. Write {name} where the name goes and add your people: each one gets their own letter, with their name on the envelope."],
    ],
  },
  party: {
    words: [
      "Party at mine on Saturday, from 9 until the neighbours complain. Bring a drink and one song nobody can sit through.",
      "No reason, no speeches, no presents. Just [day], at [place], and everyone I like in one room.",
      "{name}, you said we never do anything. [Day], 9 pm, my place. Now you have to come.",
    ],
    qa: [
      ["What should a party invitation say?", "When it starts, where it is, what to bring and whether friends can come too. Anything else is decoration, and decoration is welcome."],
      ["Can guests see who else is coming?", "No. Each guest sees their own reply, and you see everybody's. If you want to share the list, put it in the group chat."],
    ],
  },
  birthday: {
    words: [
      "[Name] is turning [age]! There'll be cake at 5, games until 7 and a bag of sweets for the way home.",
      "I'm [age] on Saturday and I refuse to do it alone. Dinner is at 9. Your company is the present.",
      "Shh. It's a surprise. Be at [place] at 8, not at 8:10, and don't park in front.",
    ],
    qa: [
      ["How do I write a surprise party invitation?", "Put the word surprise in the first line, give a time half an hour before the person arrives, and say who to write to instead of them. Personal links help: nobody forwards them to the birthday group by mistake."],
      ["What time should a children's party end?", "For under-sevens, two hours is plenty. Write the end time on the invitation, as it's the first thing parents look for."],
    ],
  },
  wedding: {
    words: [
      "Together with our families, we invite you to our wedding. The ceremony is at half past five, and dinner is under the trees.",
      "{name}, after nine years, two cities and one very stubborn cat, we're getting married. We'd love you to be there.",
      "We're keeping it small, so this invitation is just for you. Please reply by [date] so we can set the table.",
    ],
    qa: [
      ["When should wedding invitations go out?", "Six to eight weeks before, or three months if many guests are travelling. If the date is fixed earlier, send a save the date first and the invitation later."],
      ["How do I ask guests to reply by a date?", "The reply block has a deadline field, and guests see it next to the buttons. Set it a week before the caterer needs the number."],
    ],
  },
  dinner: {
    words: [
      "Dinner at ours on Friday. There's a lot of food and not many chairs, so do tell us if you're coming.",
      "{name}, I finally learned to make [dish]. I need witnesses. [Day] at 9.",
      "Six people, one long table, phones in the hall. Tell me if there's anything you don't eat.",
    ],
    qa: [
      ["How do I ask about allergies in an invitation?", "One line in the text: “Tell me if there's anything you don't eat.” With your WhatsApp or email on the reply block, guests can answer yes and write to you in the same step."],
      ["Should I put the menu on the invitation?", "If it's the reason to come, yes. Use the schedule block for the courses. If it's a surprise, say only that nobody will leave hungry."],
    ],
  },
  graduation: {
    words: [
      "Four years, one thesis and more coffee than I'll admit. I've graduated. Come and help me believe it.",
      "{name}, you listened to me complain about every exam. You have earned this party as much as I have.",
      "Our [name] has done it. Join us after the ceremony for lunch and a very proud toast.",
    ],
    qa: [
      ["Ceremony and party: one invitation or two?", "One, with both in the schedule and a line saying which part is for family only. If the hall has limited seats, make two invitations, so nobody reads about a ceremony they can't attend."],
      ["How do I say no gifts?", "Use the gift block and write it plainly: “No presents, please. Come, that's the gift.” It's kinder than leaving people to guess."],
    ],
  },
  baby: {
    words: [
      "There's someone very small on the way, and we'd like you to meet their parents one last time while they've slept.",
      "{name}, join us for a baby shower for [name]. Tea, cake and no silly games, we promise.",
      "One more sleep, then about a thousand fewer. Come and celebrate [name] before the baby does it for us.",
    ],
    qa: [
      ["Who should host a baby shower?", "Anyone close to the parents: a friend, a sister, a colleague. Sign with the host's name, so guests know who to write to and the parents don't have to organise it."],
      ["When is the best time for a baby shower?", "Between four and eight weeks before the due date. Early enough to be comfortable, late enough to know what's still missing."],
    ],
  },

  meetup: {
    title: "Free meetup invitations online", h1: "Meetup invitations",
    intro: "A meetup invitation has one job: to get someone who doesn't know anybody through the door. Say who it's for, what the talks are and what happens in the half hour afterwards.",
    example: ["{name}, see you at Night Shift #12", "Two talks on databases that woke us up at 3 am, pizza in between, and time to meet the person next to you.", "The Night Shift crew", "Loft Nine", "9 Tanner Street, London"],
    words: [
      "Two talks, fifteen minutes each, then pizza. First time? Look for the person with the red lanyard.",
      "{name}, you said you'd come to the next one. This is the next one. [Day], 7 pm, [place].",
      "No pitches, no recruiters on stage, no badge with your company on it. Just people who work on [topic].",
    ],
    qa: [
      ["What makes a good meetup invitation?", "The titles of the talks, how long they last and whether beginners are welcome. People decide on those three, not on the venue."],
      ["How many people reply yes and don't turn up?", "At free events, often a third or more. Ask for a yes or no here, send the link again the day before, and put out chairs for two thirds of the yeses."],
      ["Can I use the same invitation every month?", "Duplicate last month's, change the date and the talks, and share the new link. The old one keeps showing the old evening."],
    ],
  },
  hackathon: {
    title: "Free hackathon invitations online", h1: "Hackathon invitations",
    intro: "Nobody joins a hackathon for the poster. They join because the rules are clear, the weekend is planned and there's somewhere to sleep or a train home. Put all of that in one link.",
    example: ["48 hours to fix the bus", "One open dataset, twelve teams and a jury that takes the bus to work. Come with a team or find one at breakfast.", "Open Streets Lab", "The Old Depot", "40 Garage Road, Leeds"],
    words: [
      "One weekend, one problem, no slides until Sunday. Come alone and we'll find you a team by 10 am.",
      "{name}, we need someone who can draw. Not code: draw. [Day], [place], breakfast included.",
      "Bring a laptop, a charger and a pillow. We have wifi, power, coffee and people who know the API.",
    ],
    qa: [
      ["What should a hackathon invitation include?", "Start and end times, team size, what participants can keep, what the prizes are, and whether you can stay overnight. The schedule block fits the whole weekend."],
      ["How do I invite designers as well as developers?", "Say so in the first line and name the skill you're missing. “Teams are short of people who can draw” works better than “all profiles welcome”."],
      ["Can each team have its own invitation?", "Yes. Add the teams as guests instead of people: every team gets its own link and answers once."],
    ],
  },
  demoday: {
    title: "Free demo day invitations online", h1: "Demo day invitations",
    intro: "Investors get ten of these a week. The ones they open have their name on them, say who is presenting, and let them answer without filling in a form.",
    example: ["{name}, seven companies in one hour", "Seven teams, five minutes each, nothing that isn't already in someone's hands. Drinks with the founders afterwards.", "Harbour Accelerator", "Customs House", "1 Quayside, Dublin"],
    words: [
      "Eight demos. No slides about the size of the market. [Day], 6 pm, [place].",
      "{name}, the third team tonight is building what you wrote about in March. We saved you a seat at the front.",
      "Come for the demos, stay for the questions you can't ask in a video call.",
    ],
    qa: [
      ["How do I invite investors to a demo day?", "By name, three weeks ahead, with the list of companies and one line about each. Add their names as guests and each receives an envelope addressed to them."],
      ["How long should a demo day last?", "Under ninety minutes of demos. Put the order of the teams in the schedule, so someone who can only stay for half an hour knows which one."],
      ["Can I let people watch online?", "Yes, with a link block to your stream. Make a second invitation for those watching from home, so nobody turns up at the wrong door."],
    ],
  },
  workshop: {
    title: "Free workshop invitations online", h1: "Workshop invitations",
    intro: "People sign up for a workshop when they can picture leaving with something. Show the thing they'll make, say what level it's for, and list what to bring.",
    example: ["Bind your own notebook", "Three hours, one needle, waxed thread and a notebook that lies flat. You don't need to have sewn before.", "Ines, Paper Room", "Paper Room", "22 Glover Lane, Edinburgh"],
    words: [
      "You'll arrive with an idea and leave with a [thing]. All materials are on the table. Wear something that can get dirty.",
      "Eight places, because there are eight chairs. Reply yes and one of them is yours.",
      "{name}, for this one you don't need to know anything. That's what the first twenty minutes are for.",
    ],
    qa: [
      ["How do I say what people need to bring?", "Give it its own line or its own step in the schedule. If it's buried in a paragraph, two people will arrive without it."],
      ["How do I handle limited places?", "Say the number in the text and watch the replies, which arrive next to each name. When you're full, change the text to say so: the link people already have will show it."],
      ["Can I charge for the workshop?", "Yes, elsewhere: add a link block to your payment page. Magic Envelope doesn't take payments or a share of them."],
    ],
  },
  webinar: {
    title: "Free webinar invitations online", h1: "Webinar invitations",
    intro: "A webinar competes with everything else on the same screen. Promise one useful thing, give the hour with its time zone, and put the link where a thumb can find it.",
    example: ["Reading a balance sheet in 40 minutes", "Live, with a real one in front of us. Questions in the chat from the first minute.", "Nora Whitlock", "Online", "The link is on this invitation"],
    words: [
      "Forty minutes, one subject, cameras off. You'll leave knowing how to [skill].",
      "{name}, this is the session you asked for after the last one. Wednesday, 5 pm London time.",
      "If you can only stay for ten minutes, come for the first ten.",
    ],
    qa: [
      ["How do I show the time zone?", "Write it in the text, with the city: “5 pm London, 6 pm Madrid”. The date on the invitation is the host's local time."],
      ["Where does the joining link go?", "In a link block under the date. It can be your Zoom, Meet or YouTube address, and if it changes, update the invitation and everyone has the new one."],
      ["When should I remind people?", "The day before and an hour before. Send the same link: it opens on the button they need."],
    ],
  },
  opening: {
    title: "Free grand opening invitations online", h1: "Opening invitations",
    intro: "A shop only opens once. Before the sign goes up for everyone, send the people who helped, the neighbours and the first customers an envelope with their name and an hour that is just for them.",
    example: ["The oven is on", "We open on Saturday. On Friday it's just you, the first loaves and a glass of something cold.", "Marta and Joel", "Crumb Bakery", "5 Station Parade, Bath"],
    words: [
      "The paint is dry and the till works. Come and see it before everybody else does.",
      "{name}, you carried boxes up these stairs. You cut the ribbon. [Day], 7 pm.",
      "We open at 10 on Saturday. If you come on Friday at 7, we'll open just for you.",
    ],
    qa: [
      ["Who do I invite to an opening?", "Neighbours, suppliers, the people who lent a hand and a few customers who live nearby. They are the ones who come back on a Tuesday."],
      ["Before or after the real opening?", "The evening before works best. Your guests see it empty, you find out what's missing, and the first public day starts with something to talk about."],
      ["Can I offer something for coming?", "Yes: write it in the text, or add a QR block that leads to the offer. Anyone with the link can see it, so keep real discount codes to one per person."],
    ],
  },
  booklaunch: {
    title: "Free book launch invitations online", h1: "Book launch invitations",
    intro: "A book launch is a reading, a queue and a drink. Put the cover at the top, say who is in conversation with whom, and tell people whether they can buy the book there.",
    example: ["“The Salt Room” is out", "A short reading, a longer conversation with Tom Ackroyd, and a pen that works.", "Helen Marsh", "Foxglove Books", "18 High Street, Hay-on-Wye"],
    words: [
      "It took six years to write. It will take you an evening to hear why. [Day], [bookshop].",
      "{name}, you're in the acknowledgements. Come and find the page.",
      "A reading of ten minutes, I promise. Then wine, and I'll sign anything you put in front of me.",
    ],
    qa: [
      ["What goes on a book launch invitation?", "The cover, the title, who is presenting it, the bookshop and the time. Add one sentence from the book: it says more than any description."],
      ["Do people have to buy the book?", "Say it either way. “Copies on the night for £14” removes the doubt, and so does “come even if you've already read it”."],
      ["Can readers in other cities join?", "Make a second invitation for them with a link to the stream or to order a signed copy, and keep the first for those who can be in the room."],
    ],
  },
  loveletter: {
    title: "Write a love letter online, free", h1: "Write a love letter",
    intro: "It doesn't need to rhyme. It needs one thing only the two of you know, one thing you've never said, and their name on the envelope.",
    example: ["For the one who steals the duvet,", "I counted: eleven years, four flats and one argument about the map that you were right about. I'd do all of it again, including the map.", "Yours, still cold"],
    words: [
      "I don't have a big reason to write. You were asleep, the light was on your side of the bed, and I thought: this is it.",
      "I fell in love with you on a very ordinary Tuesday. I've never told you which one.",
      "If I'm bad at saying this out loud, it's because out loud you look at me and I forget the words.",
    ],
    qa: [
      ["How do I start a love letter?", "With a moment, not a declaration. “Do you remember the bus in the rain?” gets further than “My dearest love”, and it can only be for one person."],
      ["How do I end it?", "Say what you want to happen next, even if it's small: “See you at eight”, “Keep this”. Then sign with the name only they use."],
      ["Is it private?", "The link isn't listed anywhere and search engines are told not to index it, but whoever has it can open it. For something you want kept, download it and print it too."],
    ],
  },
  thanks: {
    title: "Free thank-you letters online", h1: "Thank-you letters",
    intro: "Most thank-you notes thank someone for a thing. The ones people keep say what the thing changed. Write it once, put {name} where the name goes, and everyone gets their own.",
    example: ["Thank you, {name}", "For the chairs, for the extra hour, and for not saying anything about the cake. The day was what it was because you were in it.", "Clara and Hugh"],
    words: [
      "Thank you for coming. And thank you for staying until we'd stacked the last chair, which nobody saw but us.",
      "The [gift] is already in use. We think of you every time it makes that noise.",
      "You said it was nothing. It wasn't nothing to me.",
    ],
    qa: [
      ["How soon should I send a thank-you letter?", "Within two weeks of a party, up to three months after a wedding. A late one is still better than none, and it doesn't need an excuse."],
      ["How do I thank many guests without copying and pasting?", "Keep the guest list from the invitation, write one letter with {name} in it, and each person opens an envelope addressed to them. Add a personal line to the five who deserve it."],
      ["What do I write to thank someone for money?", "Say what it will become. “It's now the first night of our trip” says thank you without mentioning the amount."],
    ],
  },
  futureself: {
    title: "Write a letter to your future self", h1: "A letter to your future self",
    intro: "Write down what worries you today, what a normal Wednesday looks like and what you hope is different. Magic Envelope doesn't hold the letter until a date: you choose when to open it, so put the day on the envelope and the link in your calendar.",
    example: ["Dear me, at forty,", "Today I'm scared of the phone call on Monday. You already know how it went. I hope you still swim, and that you've forgiven Mum.", "You, at thirty"],
    words: [
      "Today I worry about three things. I bet you can only remember one of them.",
      "Don't laugh at what I wanted. I didn't know what you know.",
      "If it didn't work out, I hope it at least makes a good story by now.",
    ],
    qa: [
      ["Can it be delivered on a certain date?", "Not by itself. The letter exists as soon as you save it. Put the link in your calendar on the day you want to open it, or write “Open in 2036” on the envelope and print it."],
      ["What should I write about?", "Ordinary details: what you paid for rent, who you had lunch with, the song you can't get rid of. In ten years those surprise you more than the resolutions do."],
      ["Can a whole class do it?", "Yes. Each pupil writes their own and keeps the link or a printed copy. It needs no accounts and no email addresses."],
    ],
  },
  ask: {
    title: "Will you be my bridesmaid? Cards and letters", h1: "“Will you be my…?” letters",
    intro: "Bridesmaid, best man, godmother, witness: it's a question you only ask someone once. Ask it in an envelope with their name, and let them answer yes right there.",
    example: ["{name}, I have a question", "You held my hair back in Lisbon and my hand at the hospital. Will you hold the flowers while I say yes?", "Sara"],
    words: [
      "I can do this without a lot of things. Not without you. Will you be my [bridesmaid / best man]?",
      "We've chosen a name, a cot and a godmother. Two of them don't know it yet. Will you be one?",
      "The job is unpaid, the hours are long and the dress is green. Will you be my maid of honour?",
    ],
    qa: [
      ["How do I ask someone to be my bridesmaid?", "Before the date is public, one by one, with a reason that only fits that person. Add your friends as guests and write {name}: each opens her own."],
      ["How do I ask someone to be a godparent?", "Say what you're hoping for: someone at the ceremony, or someone to ring at two in the morning when they're fifteen. It makes it easier to say yes, and to mean it."],
      ["What if they say no?", "Leave them room. The reply also has maybe and no, and a line like “whatever you answer, I want you there” keeps the friendship above the role."],
    ],
  },
  housewarming: {
    title: "Free housewarming invitations online", h1: "Housewarming invitations",
    intro: "New address, half the boxes still closed, and everyone asking when they can see it. A housewarming invitation is also how people save where you live, so put the map in it.",
    example: ["Mind the boxes", "We have a table, nine glasses and a view of the canal. Chairs are on their way. Come anyway.", "Lena and Amir", "Flat 3, at last", "27 Wharf View, Birmingham"],
    words: [
      "We've moved. The sofa hasn't. Bring something to sit on and come and see it.",
      "{name}, here's the new address. The bell doesn't work, so knock, or shout.",
      "Drop in whenever you like between 5 and 10. We'll be giving the tour on the hour, it takes four minutes.",
    ],
    qa: [
      ["How soon after moving should the party be?", "Between three and six weeks: the kitchen works, and you still have an excuse for the bare walls."],
      ["How do I answer “what shall I bring?”", "On the invitation, before they ask. The gift block is made for it: “A plant that's hard to kill” is more useful than “nothing, just yourself”."],
      ["How do I explain how to get there?", "The place block gives every guest a map and directions. Use the text for what a map can't say: the bell, the floor, the dog."],
    ],
  },
  christmas: {
    title: "Free Christmas dinner invitations online", h1: "Christmas invitations",
    intro: "In December everyone has three dinners on the same night. The invitation that arrives first, with a time and who's bringing the pudding, is the one that gets the evening.",
    example: ["Christmas Eve at Auntie Jo's", "The good plates are out. We eat at 8, the children do their play at 10, and nobody drives home.", "Auntie Jo", "The yellow house", "6 Orchard Close, York"],
    words: [
      "There's a chair with your name on it. Literally: the children made labels.",
      "{name}, the company dinner is on the 18th. No speeches over two minutes and no reply-all.",
      "Secret Santa, up to £15, nothing that makes a noise. Dinner at 8.",
    ],
    qa: [
      ["When should I send Christmas invitations?", "In the last week of November for family, and by mid-November for a company dinner. The weekends before Christmas fill up first."],
      ["How do I organise who brings what?", "Use the schedule block as a list: starters, Pat; pudding, Jo. Everyone sees the same one, and when it changes nobody needs a new message."],
      ["Can I send a Christmas letter instead?", "Yes. Start from a letter, add a photo from this year, and put {name} at the top. It can go to everyone you would have sent a card."],
    ],
  },
  halloween: {
    title: "Free Halloween party invitations online", h1: "Halloween invitations",
    intro: "A Halloween invitation should be a little unsettling and completely clear about two things: whether a costume is compulsory, and what time the children go home.",
    example: ["Come in. The door is already open.", "Costumes are compulsory. The ones who come as themselves go down to the cellar first.", "The people upstairs", "Number 13", "13 Crow Lane, Whitby"],
    words: [
      "The last person to leave last year still hasn't. Come and look for them.",
      "{name}, it knows where you live. We only know your phone number. [Day], 9 pm.",
      "From 5 to 7, sweets and small ghosts. From 9, everyone who isn't afraid of the dark.",
    ],
    qa: [
      ["How do I set a costume theme?", "Use the dress code block with a few pictures. “Horror films before 1990” gives people an idea. “Come dressed up” gives you eleven witches."],
      ["One party for children and adults?", "Two times on one invitation work well, as in the third wording here. If the evening is really frightening, make it a separate one."],
      ["Which styles look like Halloween?", "Spooky has the night sky and the moon, Gothic the old church lettering, and Cinema the red curtain for a film night."],
    ],
  },
  savethedate: {
    title: "Free save the date cards online", h1: "Save the date cards",
    intro: "A save the date says three things: who, when and roughly where. Everything else can wait for the invitation. Send it as soon as the date is certain, and not a day before.",
    example: ["Keep 19 September free", "We're getting married in Whitstable. The proper invitation will follow. For now, just don't book anything.", "Beth and Callum", "By the sea", "Whitstable, Kent"],
    words: [
      "Save the date: [date], [town]. Invitation to follow, speeches too, sadly.",
      "{name}, before you book your holiday: [date]. We're getting married and you're coming.",
      "We have a date, a place and no idea about the flowers. Put it in your diary.",
    ],
    qa: [
      ["How early should I send a save the date?", "Six to eight months ahead, and up to a year if it's abroad or on a bank holiday weekend. Closer than four months, skip it and send the invitation."],
      ["Do I have to invite everyone who gets one?", "Yes. A save the date is a promise, so send it only to people who are certain to be on the final list."],
      ["Can I turn it into the invitation later?", "Yes. Add the times, the map and the replies to the same one and press Update: the link everybody saved then opens the full invitation, with the same guest list."],
    ],
  },
  baptism: {
    title: "Free baptism and christening invitations online", h1: "Baptism invitations",
    intro: "A baptism has two places and two times: the church, where being late is noticed, and lunch, where it isn't. Put both in the schedule and say who the godparents are.",
    example: ["Oliver's christening", "Eleven o'clock at the font, one o'clock at the table. His godparents are Anna and Will, and he has promised nothing.", "Kate and James", "St Mary's Church", "Church Lane, Ludlow"],
    words: [
      "On [day] we're baptising [name], and we'd like the people who'll watch [him/her] grow up to be there.",
      "The ceremony is at 11 and it's short. Lunch is at 1 and it isn't.",
      "{name}, you were the first to hold [baby]. Come and see [him/her] get very wet.",
    ],
    qa: [
      ["Who should the invitation come from?", "The parents, or the baby if that makes you smile: “My name is Oliver and I'm being baptised”. Naming the godparents is a kind thing to do, as they can't say it themselves."],
      ["How do I invite some people only to the lunch?", "Make two invitations. It takes a minute to duplicate one, and nobody has to read about a part they aren't invited to."],
      ["Is there something to keep afterwards?", "Download the invitation as an image and print it: with the date, the place and the names, it goes straight into the album."],
    ],
  },
  communion: {
    title: "Free First Communion invitations online", h1: "First Communion invitations",
    intro: "First Communion is the first party a child really helps to plan. Let them choose the colour and the title, and keep the church, the lunch and the timetable for yourself.",
    example: ["My First Communion", "I've learned all the songs, and I only get nervous in the second one. Afterwards there's lunch and a bouncy castle.", "Grace", "Church of the Holy Family", "2 Abbey Road, Galway"],
    words: [
      "I'm making my First Communion and I'd like you to be in the photo. Love, [name].",
      "[Name] is making [his/her] First Communion on [day]. Mass is at 12, and lunch is at 2 in [place].",
      "{name}, Grandma is doing the cake and Dad is doing the speech. Please come for the cake.",
    ],
    qa: [
      ["When do First Communion invitations go out?", "About two months before. May weekends fill up with other communions, and families with two children may have to choose."],
      ["What do guests give?", "It varies from family to family, so they'll be glad of a hint. The gift block can hold an idea, a list or a simple “your company is enough”."],
      ["Can my child make the invitation?", "Yes, with you beside them. Picking a style and writing the title is the fun part, and there's no account to create and nothing to pay."],
    ],
  },
  quinceanera: {
    title: "Free quinceañera invitations online", h1: "Quinceañera invitations",
    intro: "Mass, waltz, dinner, and a court of friends who need to know what to wear. A quinceañera invitation carries more logistics than most weddings, and all of it fits behind one envelope.",
    example: ["Valeria's fifteen", "Mass at five, the waltz at eight, and after that the dance floor belongs to everybody.", "Valeria and her parents", "Salón Las Palmas", "812 Mission Road, San Antonio"],
    words: [
      "One night, one waltz and everyone who watched me grow up. Please be there for my quince.",
      "With the blessing of God and the help of my parents, I invite you to celebrate my fifteen years.",
      "{name}, you're in my court. Rehearsal is on [day], and the colour is [colour]. Don't be late for the waltz.",
    ],
    qa: [
      ["How do I tell the court what to wear?", "Use the dress code block with photos of the colour and the cut. Make a separate invitation for damas and chambelanes with the rehearsal dates in its schedule."],
      ["Do I list the padrinos?", "Yes, it's their place of honour. A text block headed “With the support of” and their names is the usual way."],
      ["In English or in Spanish?", "In both, if your family needs it. Duplicate the invitation, change the language, and send each guest the one they'll read more easily."],
    ],
  },
};
