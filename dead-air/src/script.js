// DEAD AIR: the script. w speaker, t line, c camera, m mood, a clip. Ids are derived for the voice files.
const L=(w,t,c,o={})=>({w,t,c,...o});
export const WHO={ren:['Ren','蓮'],natsuki:['Natsuki','夏希'],kaoru:['Kaoru','薫'],goro:['Goro','五郎'],velvet:['Velvet','ベルベット'],iwao:['Iwao','巌'],hakuun:['Hakuun','白雲'],producer:['The Producer','プロデューサー'],shinji:['Shinji','真司']};
export const SC={
prologue:[
 L('natsuki','Hey. You in the red jacket. If you can hear this, turn your radio down a little, because I do not want them hearing me.','wide',{r:1}),
 L('ren','Who is this? How did you get on this frequency?','cu:ren'),
 L('natsuki','My name is Natsuki, I run a pirate station out of a van. It is one minute to three. Whatever that big screen says to you, please keep your hands up.','screen',{r:1}),
 L('producer','Good evening, Kagero City, and welcome back to Channel Thirteen. It is three o\'clock in the morning, and we have a brand new face tonight.','screen',{sig:1,r:1}),
 L('shinji','Oh good, it\'s just a kid. Listen, nothing personal, okay? The voice on the TV said if I win one more, I get to go home.','two',{a:'talk'}),
 L('ren','I\'m not here for your show. I\'m looking for my sister.','cu:ren',{m:'Angry'})],
after_prologue:[
 L('shinji','No, no, wait. My name is Shinji Mori. I drive the number nine bus. Somebody has to remember that. Please, just say it back to me.','cu:shinji',{m:'Sorrow'}),
 L('ren','Shinji? Hey, hold on to me. Shinji!','two',{fade:'shinji'}),
 L('natsuki','Hey, you still there? I lost the picture for a minute. Who were you talking to just now?','cu:ren',{r:1}),
 L('ren','The man I was fighting. He drove the number nine bus. You didn\'t see him?','cu:ren',{m:'Surprised'}),
 L('natsuki','There is no number nine bus. But I believe you, because I have a notebook full of names in my own handwriting, and I don\'t recognize a single one of them.','cu:natsuki',{r:1,at:'natsuki'}),
 L('ren','My sister\'s name is Kaoru. Ten days ago she lived with me. Now our own mother says she only ever had one kid.','two2'),
 L('natsuki','Then she lost on Channel Thirteen, and you\'re the only one who noticed. The signal runs through four relays, and each one has a champion guarding it. Knock out all four and the tower has to open its doors.','cu:natsuki',{a:'talk'}),
 L('natsuki','And Ren? You can always walk away from a fight. Everybody in this city forgets that. Don\'t you forget it too.','cu:natsuki')],
goro_pre:[
 L('goro','You\'re standing in my lot. There used to be twenty of us in this lot, you know. I\'ve got every one of their names sewn into this coat.','wide'),
 L('ren','So where did they go?','cu:ren'),
 L('goro','That\'s the thing. I read the names every night, and I can\'t picture one face. Some nights I think I sewed them on just to feel popular.','cu:goro',{m:'Sorrow'}),
 L('ren','The relay behind you did that. Let me break it.','two'),
 L('goro','If I lose, my name goes too, and there\'s nobody left to sew it on. So you\'re going to have to put me down, little man.','cu:goro',{m:'Angry'})],
goro_post:[
 L('goro','Ha! You hit like somebody I used to know. Hold on. Tetsu. Tetsu used to laugh with his mouth full. I remember that!','cu:goro',{m:'Joy',a:'laugh'}),
 L('ren','Then he was real, and so were the others. Keep reading the names.','two'),
 L('goro','A woman in a white coat came through here before you did. She beat me in four seconds, and then she apologized. She told me to go easy on you.','cu:goro'),
 L('ren','She knew I was coming?','cu:ren',{m:'Surprised'}),
 L('goro','Kid, she looked at me like you were already standing here. Take my charge with you. Put your whole back into it.','cu:goro')],
velvet_pre:[
 L('velvet','Welcome to the Noctiluca, sweetheart. You can sit anywhere you like except that stool.','wide'),
 L('ren','Who\'s it for?','cu:ren'),
 L('velvet','I wish I knew. I pour a whiskey and set it there at midnight, and I throw it out at three. I\'ve done that for a year, and it makes me cry every single time.','cu:velvet',{m:'Sorrow'}),
 L('ren','You made a deal with them, didn\'t you?','two'),
 L('velvet','They asked me for somebody I loved, and in return the lights stay on. I don\'t remember saying yes. So come and dance with me, before I start thinking about it.','cu:velvet',{m:'Angry'})],
velvet_post:[
 L('velvet','June. Her name was June. She played the piano so badly, and nobody was ever allowed to say so.','cu:velvet',{m:'Joy'}),
 L('ren','She might come back, if I can shut the whole thing off.','two'),
 L('velvet','Your girl in the white coat sat right there on the floor and asked me for a glass of water. She\'s so tired, honey. She fights every single night.','cu:velvet',{m:'Sorrow'}),
 L('ren','She lost. That\'s why everyone forgot her.','cu:ren'),
 L('velvet','Is that what you think? Honey, that woman has never lost a fight in her life. Here, take my spin. It\'s all in the hip.','cu:velvet')],
iwao_pre:[
 L('iwao','You\'d better eat something if you\'re going to stand around in this wind. I packed two lunches again. I always pack two.','wide'),
 L('ren','Who\'s the second one for?','cu:ren'),
 L('iwao','Nobody. I live alone, I always have. But I cut the sausages into little octopuses. What kind of grown man does that for himself?','cu:iwao',{m:'Sorrow'}),
 L('ren','I think you had a kid.','two'),
 L('iwao','Don\'t you say that to me. Don\'t you say that unless you can prove it. Get your hands up.','cu:iwao',{m:'Angry'})],
iwao_post:[
 L('iwao','Mika. She\'s six. She hates carrots, and she hides them under the rice. How could I forget that? How does a man forget that?','cu:iwao',{m:'Sorrow'}),
 L('ren','You didn\'t. Your hands kept making her lunch.','two'),
 L('iwao','The woman who runs that show, she said the same thing to me. She said the hands remember. Then she started talking about her little brother.','cu:iwao'),
 L('ren','What did she say about me?','cu:ren',{m:'Surprised'}),
 L('iwao','She talked about you the way I\'ve been talking about Mika. In the past tense. Take this swing of mine, and go and get her.','cu:iwao')],
hakuun_pre:[
 L('hakuun','You took the stairs two at a time. You did that when you were nine years old as well, and you were sick on my shoes.','wide'),
 L('ren','I\'ve never been here before in my life.','cu:ren'),
 L('hakuun','Look at the wall behind you. Every student carves a name. Kaoru Kurose, eleven years ago. And next to it, Ren Kurose. Read me the date on yours.','cu:hakuun'),
 L('ren','It\'s the same day. But I don\'t remember any of this. Why don\'t I remember this?','two',{m:'Surprised'}),
 L('hakuun','Show me what your body remembers, and then we will talk about the rest of you.','cu:hakuun')],
hakuun_post:[
 L('hakuun','Good. Your mind was taken, but nobody thought to take your feet.','cu:hakuun',{m:'Joy'}),
 L('ren','Taken? Kaoru\'s the one who disappeared.','cu:ren'),
 L('hakuun','Is she? She came up here one winter night asking everyone in the city about a brother that nobody had ever heard of. Think about that on your way down.','cu:hakuun'),
 L('hakuun','I will give you one more lesson. They can broadcast a punch, and they can broadcast a kick. The only strike they cannot put on television is the one that nobody throws.','two')],
tower_open:[
 L('natsuki','Ren, that was the last relay! The whole channel just went dark and came back. The doors at the bottom of the tower are standing wide open.','cu:ren',{r:1}),
 L('ren','That means they want me to come in.','cu:ren'),
 L('natsuki','Of course they do. You\'re the best thing they\'ve had on in years. Please be careful in there, all right?','cu:ren',{r:1})],
producer_pre:[
 L('producer','There he is! Do you know what our numbers were tonight? Every set in the city, and half of them weren\'t even plugged in.','wide',{a:'talk'}),
 L('ren','Where is my sister?','cu:ren',{m:'Angry'}),
 L('producer','Upstairs, where she always is. She\'s our champion. She has been our champion for three hundred and sixty-four nights.','cu:producer'),
 L('ren','She\'s only been gone for ten days.','two',{m:'Surprised'}),
 L('producer','Oh, my dear boy. You have only been back for ten days. Shall we give the people at home something to watch?','cu:producer',{a:'bow'})],
producer_post:[
 L('producer','Marvellous. Simply marvellous. Go on up, the elevator is waiting. She hasn\'t been told who the challenger is.','cu:producer',{fade:'producer'}),
 L('ren','You\'re not a person at all, are you?','cu:ren'),
 L('producer','I\'m whatever is on when nobody turns it off. Break a leg, Ren.','cu:producer',{r:1})],
kaoru_pre:[
 L('kaoru','No. No, not you. They promised me it would never be you.','cu:kaoru',{m:'Surprised'}),
 L('ren','Kaoru, it\'s me. I came to take you home. Everybody forgot you, but I didn\'t.','two'),
 L('kaoru','You have it backwards, Ren. You were the one who lost. A year ago tonight, down on that crossing. I watched you turn into static in my arms.','cu:kaoru',{m:'Sorrow'}),
 L('kaoru','Mom set the table for two. Your room was a closet. So I came up here, and I told them I would fight for them every night if they put you back.','cu:kaoru',{m:'Sorrow'}),
 L('ren','And if you ever lose?','cu:ren'),
 L('kaoru','Then you go off the air for good. And now they\'ve put you in front of me. If I win, I lose you. If I lose, I lose you. That\'s a very good episode, isn\'t it?','cu:kaoru'),
 L('producer','And we are live. Viewers at home, please don\'t touch that dial.','wide',{r:1,sig:1})],
kaoru_mid:[L('kaoru','You used to walk off in the middle of everything. Dinner, homework, piano. I never thought I\'d miss it so much.','none',{r:1})],
end_champion:[
 L('kaoru','It\'s all right. You got so strong. Say my name sometimes, okay? Out loud, even if people stare.','cu:kaoru',{m:'Joy',fade:'kaoru'}),
 L('ren','No. Kaoru, no, I take it back. I take it back!','cu:ren',{m:'Sorrow'}),
 L('producer','Ladies and gentlemen, your new champion! We\'ll see him right here tomorrow night, at three o\'clock. And the night after that.','wide',{r:1,sig:1})],
end_true:[
 L('kaoru','What are you doing? Ren, pick your hands up. They\'re watching.','cu:kaoru',{m:'Surprised'}),
 L('ren','Let them watch. I\'m not going to hit you, and you\'re not going to hit me. We\'re just two people standing on a roof.','cu:ren'),
 L('producer','Excuse me. There is a fight scheduled. You can\'t simply stop, we have nothing else to put on.','wide',{r:1,sig:1}),
 L('kaoru','It\'s cold up here. Did you eat anything today?','two'),
 L('ren','Some guy at the harbour gave me a sausage shaped like an octopus.','cu:ren',{m:'Joy'}),
 L('producer','Throw something! Somebody throw something! They\'re changing the channel. Please, don\'t turn it...','wide',{r:1,sig:1,cut:1}),
 L('kaoru','Listen to that. I haven\'t heard it be quiet in a year.','cu:kaoru',{m:'Joy'}),
 L('ren','Come on. Let\'s go home.','two',{m:'Joy'})],
epilogue:[
 L('natsuki','Good morning, Kagero City. It is six fifteen, and this is a completely legal radio station, so please stop calling the police about it.','wide',{r:1}),
 L('natsuki','Traffic is slow on the coast road, because the number nine bus is running again and everybody on it keeps hugging the driver.','bus',{r:1}),
 L('natsuki','And if there is anybody out there that you haven\'t talked to in a while, go and call them. Say their name out loud. This is Natsuki, signing off.','beach',{r:1}),
 L('ren','She does know we can hear her from here, right?','beach2',{m:'Joy'}),
 L('kaoru','Let her have it. Hey, Ren? Race you to the water.','beach2',{m:'Joy'})],
};
export const BOSS={
 goro:{sty:'goro',hp:125,bars:2,ai:.42,tech:'fhp',tn:'Yanagi Charge',tj:'柳町特攻',how:'toward + heavy punch',chan:'relay 1',place:'goro',hood:'Yanagi Old Town',at:'in Yanagi Old Town'},
 velvet:{sty:'velvet',hp:120,bars:2,ai:.5,tech:'bhk',tn:'Noctiluca Spin',tj:'夜光旋風',how:'away + heavy kick',place:'velvet',hood:'the neon district',at:'in the neon district'},
 iwao:{sty:'iwao',hp:150,bars:2,ai:.46,tech:'bhp',tn:'Pier Nine Hammer',tj:'九番槌',how:'away + heavy punch',place:'iwao',hood:'the harbour',at:'at the harbour'},
 hakuun:{sty:'hakuun',hp:125,bars:2,ai:.62,tech:'fhk',tn:'Empty Gate Kick',tj:'空門蹴',how:'toward + heavy kick',place:'shrine',hood:'Tengu Mountain',at:'on Tengu Mountain'}};
export const TAPES=[
 ['Side A, track 1',-92,30,'Testing. This is Kaoru Kurose, night one. If I talk into this thing every night, maybe I won\'t lose track of what\'s real.'],
 ['The closet',-640,62,'I took the coats out of the closet today and measured the wall. There\'s a pencil mark at 171 centimetres. I\'m 165. So whose is it?'],
 ['Lunch counter',-880,195,'I asked the noodle man about my brother. He was so kind about it. He gave me an extra egg and told me grief is strange.'],
 ['Night forty',176,-178,'I won again. They let me watch him sleep through the TV in the window. He snores. I have never been so happy to hear anything.'],
 ['Pier',985,1378,'The crane operator told me hands remember. I went home and tied a shoelace the way you taught me when I was the one who couldn\'t.'],
 ['Two hundred steps',6,-1420,'Master Hakuun let me read the wall. Your name is spelled wrong, by the way. You were nine and you were in a hurry.'],
 ['Low tide',-452,1405,'You promised we\'d race to the water once your ankle healed. I\'m writing it down here, so at least the tape knows.'],
 ['Rice',-1688,-318,'You can\'t get Channel Thirteen out here. I sat in a paddy until sunrise, and for one whole night nobody had to win.'],
 ['Night three hundred',470,-405,'He\'ll come. He never could leave a thing alone. If you ever hear this, Ren: you were always allowed to just walk away.']];
export const FN=['Kenji','Masa','Taro','Hiro','Jun','Ryo','Shun','Daichi','Kazu','Nobu','Tetsuya','Akira'],FF=['Yumi','Rika','Naomi','Emi','Sachi','Mari','Aya','Kyoko'];
export const TALK={
 fighter:['You\'ve got the look. Do you want to go a round?','I had a dream that I was on TV last night, and I woke up with bruises.','People say there\'s a woman in a white coat who never loses.','If you\'re going to stare, you might as well put your hands up.','I don\'t sleep at three anymore. Nobody on this block does.'],
 salary:['The last train left an hour ago, and honestly I\'m a little relieved.','I keep buying two coffees in the morning. I wish I knew why.','My boss forgot that he hired me. I\'ve just kept turning up.'],
 office:['There\'s an empty desk next to mine, and it has fresh flowers on it.','I\'m walking home tonight. I don\'t like what\'s on television.','Did this street always have a gap in it, right there?'],
 aloha:['The surf is terrible, but nobody tells you what to do out there.','You need a tan, my friend. When did you last see the sun?','I sold a board to a guy last week. I can\'t remember his face at all.'],
 youth:['My mom says I never had a skateboard. So whose is it, then?','Do you want to hear something weird? Try turning a TV on at three.','I\'m going to be a champion someday. A normal kind, I mean.'],
 day:['I slept straight through the night. Can you believe that?','Someone I hadn\'t thought of in ages rang me up this morning.','The TV only shows cooking programmes now. It\'s wonderful.','Is it just me, or are there more people around today?'],
 win:['All right, all right, you win. My brother used to hit like that. Huh. I have a brother.','That\'s enough! I just remembered I left the bath running. In 1986.','Good fight. I remembered a phone number while I was falling over.','Ow. There was a song she always used to hum, and I had lost it until just now.','You\'re good. I think I used to have a teacher who\'d have liked you.','Okay. You know what\'s funny? I can remember my own birthday again.'],
 lose:['Stay down for a bit. There\'s no shame in it.','Go home and get some sleep, you look awful.'],
 left:['Huh. I didn\'t know we could do that.','Fine by me. My hands hurt anyway.','You\'re just going to walk off? Actually, that sounds nice.'],
 pick:['Hey! What is your problem?','Oh, you have picked the wrong night for this.','Excuse me? All right, then. Hold my bag.','Are you serious? Fine. Let\'s do this.']};
export const DRINKS=['Kaze Cola','Hot corn soup','Canned coffee','Melon soda','Royal milk tea'];
