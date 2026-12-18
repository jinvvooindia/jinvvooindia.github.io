/* 주어 찾기 게임 문제 데이터. 형식: [단계, "주어 부분", "나머지(동사 부분)"]
   '|' 표시 없이도 주어 끝 위치와 해설이 자동으로 만들어져요. 문장을 추가할 땐 이 목록에 한 줄만 더하면 돼요. */
(function () {
  var RAW = [
    // LEVEL 1 · 짧은 주어
    [1, 'Birds', 'can fly.'], [1, 'My dog', 'likes bones.'], [1, 'The cat', 'sleeps on the sofa.'], [1, 'Tom', 'plays soccer every day.'],
    [1, 'My mother', 'cooks dinner.'], [1, 'The teacher', 'reads a book.'], [1, 'She', 'has a red bag.'], [1, 'We', 'go to school by bus.'],
    [1, 'The baby', 'is sleeping now.'], [1, 'Our class', 'has twenty students.'], [1, 'The sun', 'rises in the east.'], [1, 'Dolphins', 'live in the sea.'],
    [1, 'My friends', 'are very kind.'], [1, 'The bus', 'stops here.'], [1, 'Minho', 'drinks milk every morning.'], [1, 'The movie', 'starts at seven.'],
    [1, 'Children', 'love ice cream.'], [1, 'My father', 'drives a car.'], [1, 'The rain', 'stopped last night.'], [1, 'The students', 'are in the library.'],
    // LEVEL 2 · 형용사가 붙은 주어
    [2, 'The little girl', 'is my sister.'], [2, 'My old computer', 'does not work.'], [2, 'The tall boy', 'plays basketball well.'], [2, 'A beautiful bird', 'sat on the branch.'],
    [2, 'The new teacher', 'is very friendly.'], [2, 'Many young people', 'like pop music.'], [2, 'The big red apple', 'looks delicious.'], [2, 'My best friend', 'lives next to me.'],
    [2, 'The cold winter wind', 'blew all night.'], [2, 'Those little kids', 'are making noise.'], [2, 'A sweet smell', 'came from the kitchen.'], [2, 'Your younger brother', 'looks happy today.'],
    [2, 'The famous French chef', 'opened a new restaurant.'], [2, 'Some tiny insects', 'can carry diseases.'], [2, 'Her long black hair', 'shines in the sun.'], [2, 'The heavy wooden door', 'opened slowly.'],
    [2, 'Two small birds', 'are singing in the tree.'], [2, 'This interesting book', 'has many pictures.'], [2, 'Our new neighbors', 'invited us to dinner.'], [2, 'The shy young man', 'spoke very quietly.'],
    // LEVEL 3 · 전치사구가 붙은 주어
    [3, 'The little girl in the garden', 'is my sister.'], [3, 'The book on the table', 'belongs to Jisu.'], [3, 'The cat under the chair', 'looks hungry.'], [3, 'A man with a black hat', 'is waiting outside.'],
    [3, 'The students in my class', 'are very smart.'], [3, 'The picture on the wall', 'was painted by my uncle.'], [3, 'The bag near the door', 'is mine.'], [3, 'The boy with the glasses', 'is my cousin.'],
    [3, 'The flowers in the vase', 'smell wonderful.'], [3, 'A letter from my grandmother', 'arrived yesterday.'], [3, 'The woman at the front desk', 'gave me a map.'], [3, 'The shops on this street', 'close early.'],
    [3, 'The tallest building in the city', 'is over 300 meters high.'], [3, 'Some of the children', 'were late for school.'], [3, 'The key to the room', 'is in my pocket.'], [3, 'The teacher of our school band', 'plays the piano.'],
    [3, 'The movie about dinosaurs', 'was really exciting.'], [3, 'The sound of the waves', 'helps me sleep.'], [3, 'People in this town', 'are friendly to visitors.'], [3, 'The ball under the bed', 'belongs to our puppy.'],
    // LEVEL 4 · 관계대명사절이 붙은 주어
    [4, 'The boy who is wearing a blue jacket', 'is my brother.'], [4, 'The man who lives next door', 'is a doctor.'], [4, 'The students who study hard', 'usually get good grades.'], [4, 'The woman who teaches us math', 'is very kind.'],
    [4, 'The book that I borrowed from the library', 'was really interesting.'], [4, 'The girl who sits next to me', 'speaks three languages.'], [4, 'The dog that barked all night', 'belongs to our neighbor.'], [4, 'The movie which we watched yesterday', 'made me cry.'],
    [4, 'The people who work at this hospital', 'are very busy.'], [4, 'The cake that my mom baked', 'smelled great.'], [4, 'The boy whose father is a pilot', 'wants to fly planes.'], [4, 'The shoes that I bought last week', 'are already dirty.'],
    [4, 'A friend who understands you', 'is a real treasure.'], [4, 'The woman who is talking to Mr. Kim', 'is the new principal.'], [4, 'The bus that goes to the airport', 'leaves every ten minutes.'], [4, 'The student who won the contest', 'will visit Japan.'],
    [4, 'The teacher whom everyone respects', 'is retiring this year.'], [4, 'The restaurant where we had lunch', 'closes at nine.'], [4, 'The pen which is on your desk', 'is mine.'], [4, 'The children who were playing in the park', 'went home at six.'],
    // LEVEL 5 · 동명사구, to부정사구 주어
    [5, 'Reading books every day', 'helps me learn English.'], [5, 'To learn English', 'is not easy.'], [5, 'Playing computer games too much', 'is bad for your eyes.'], [5, 'To tell the truth', 'is always important.'],
    [5, 'Swimming in the sea', 'makes me feel free.'], [5, 'Eating vegetables', 'keeps you healthy.'], [5, 'To speak in front of many people', 'can be scary.'], [5, 'Walking to school every morning', 'is good exercise.'],
    [5, 'Making new friends', 'takes time.'], [5, 'Learning a new language', 'opens many doors.'], [5, 'To get up early', 'is a good habit.'], [5, 'Watching too much TV', 'can hurt your grades.'],
    [5, 'Taking pictures of flowers', 'is her hobby.'], [5, 'To finish the homework before dinner', 'was my goal.'], [5, 'Singing in the shower', 'makes him happy.'], [5, 'Collecting old coins', 'is an interesting hobby.'],
    [5, 'Helping others', 'makes us feel good.'], [5, 'To keep a diary every day', 'needs patience.'], [5, 'Drinking enough water', 'is important for your health.'], [5, 'Cleaning the classroom after school', 'is our duty.'],
    // LEVEL 6 · 수식어가 여러 개 붙은 긴 주어
    [6, 'The tall man standing near the window', 'is my uncle.'], [6, 'The old woman who lives in the small house at the end of the street', 'bakes cookies for the children.'],
    [6, 'The girl in the red dress who is singing on the stage', 'is my best friend.'], [6, 'The students from Canada who joined our class last week', 'speak Korean very well.'],
    [6, 'The beautiful old church on the hill behind our school', 'was built in 1890.'], [6, 'The little boy wearing a yellow raincoat and carrying a big umbrella', 'is waiting for the bus.'],
    [6, 'A famous scientist who studies animals in the rainforest', 'visited our school today.'], [6, 'The big brown dog that lives next to the bakery on Main Street', 'barks at every stranger.'],
    [6, 'Learning to play the piano after school', 'requires a lot of practice.'], [6, 'The most popular song on the radio this summer', 'was written by a young singer.'],
    [6, 'The two tired workers who came back from the long trip', 'fell asleep immediately.'], [6, 'Reading interesting stories about people from different countries', 'helps us understand the world.'],
    [6, 'The woman sitting next to my mother on the train', 'knows our family.'], [6, 'The new smartphone that my parents bought for me last month', 'has a great camera.'],
    [6, 'The kind teacher who taught us science in the first grade', 'still sends me letters.'], [6, 'To spend an hour reading before bed every night', 'helps me sleep well.'],
    [6, 'The children playing soccer in the park near my house', 'are in the same school as me.'], [6, 'The only student in our class who can speak Spanish', 'is going to Mexico this winter.'],
    [6, 'The oldest tree in the village that everyone loves', 'stands beside the river.'], [6, 'Wearing a warm coat on a freezing winter day', 'is a smart choice.']
  ];
  var PREP = ['in', 'on', 'under', 'with', 'near', 'at', 'from', 'of', 'to', 'about', 'for', 'by', 'behind', 'beside', 'between', 'above', 'over', 'across', 'around'];
  var REL = ['who', 'which', 'that', 'whom', 'whose', 'where'];
  var LV_NAME = ['', '짧은 주어', '형용사가 붙은 주어', '전치사구가 붙은 주어', '관계대명사절이 붙은 주어', '동명사구 · to부정사구 주어', '길게 이어진 주어'];
  function why(lv, sub, rest) {
    var sw = sub.split(' '), Q = function (t) { return '\u2018' + t + '\u2019'; };
    var tail = ' 그래서 주어 전체는 ' + Q(sub) + '이고, 뒤의 ' + Q(rest) + ' 부분은 주어가 아니라 동사 이하예요.';
    if (lv === 1) return '주어는 ' + Q(sub) + ' 부분이에요. 뒤의 ' + Q(rest) + ' 부분은 동사 이하라서 주어가 아니에요.';
    if (lv === 2) return Q(sw.slice(0, -1).join(' ')) + ' 부분은 ' + Q(sw[sw.length - 1]) + '에 붙어서 꾸며 주는 말이에요.' + tail;
    if (lv === 3) {
      var i = 1; while (i < sw.length && PREP.indexOf(sw[i].toLowerCase()) < 0) i++;
      return Q(sw.slice(i).join(' ')) + ' 부분은 ' + Q(sw.slice(0, i).join(' ')) + '에 붙어서 꾸며 주는 전치사구예요. 전치사구도 주어에 포함돼요.' + tail;
    }
    if (lv === 4) {
      var j = 1; while (j < sw.length && REL.indexOf(sw[j].toLowerCase()) < 0) j++;
      var kind = sw[j].toLowerCase() === 'where' ? '관계부사절' : '관계대명사절';
      return Q(sw.slice(j).join(' ')) + ' 부분은 ' + Q(sw.slice(0, j).join(' ')) + '에 붙어서 설명해 주는 ' + kind + '이에요. 꾸며 주는 절도 주어에 포함돼요.' + tail;
    }
    if (lv === 5) return Q(sub) + ' 전체가 하나의 ' + (sw[0].toLowerCase() === 'to' ? 'to부정사구' : '동명사구') + '이고, 이 덩어리가 문장의 주어예요. 뒤의 ' + Q(rest) + ' 부분은 동사 이하예요.';
    return '꾸며 주는 말이 여러 개 붙어도 동사 바로 앞까지가 모두 주어예요.' + tail;
  }
  window.SENT_LV_NAME = LV_NAME;
  window.SENT = RAW.map(function (r) {
    var sub = r[1], rest = r[2], words = (sub + ' ' + rest).split(' ');
    return { lv: r[0], sub: sub, rest: rest, words: words, end: sub.split(' ').length - 1, why: why(r[0], sub, rest) };
  });
})();
