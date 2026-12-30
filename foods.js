// Food data for Fuel. Raw ingredients are per 100 g, as weighed before cooking, in the range the USDA and Indian food tables give.
// key: name, group, kcal, protein, carbs, fat, fibre, cooked weight for each gram raw, grams in one piece or cup, its name
const ING = {
  rice: ['Rice', 'grain', 356, 7.5, 79, .6, 1.5, 2.8, 180, 'cup'], brownrice: ['Brown rice', 'grain', 360, 7.7, 76, 2.7, 3.5, 2.7, 185, 'cup'], atta: ['Wheat flour (atta)', 'grain', 341, 12, 69, 1.7, 10, 1.35, 120, 'cup'], ragi: ['Ragi flour', 'grain', 321, 7.2, 67, 1.9, 11, 3, 120, 'cup'], jowar: ['Jowar flour', 'grain', 334, 10, 68, 1.7, 10, 1.35, 120, 'cup'], rava: ['Rava (sooji)', 'grain', 360, 12.5, 72, 1, 3.9, 3, 170, 'cup'], poha: ['Poha (atukulu)', 'grain', 354, 7.4, 77, 1.1, 3.5, 2.1, 70, 'cup'], oats: ['Oats', 'grain', 379, 13.2, 67.7, 6.5, 10, 4.5, 80, 'cup'], muesli: ['Muesli', 'grain', 375, 9.5, 70, 6.5, 8, 1, 85, 'cup'], vermi: ['Vermicelli (semiya)', 'grain', 352, 12, 72, 1.1, 3, 2.7, 100, 'cup'], millet: ['Foxtail millet (korralu)', 'grain', 350, 11, 65, 4, 7, 2.7, 190, 'cup'], bread: ['Brown bread', 'grain', 250, 10.5, 44, 3.6, 6, 1, 30, 'slice'], idlibatter: ['Idli or dosa batter', 'grain', 145, 4.6, 30, .5, 1.6, .9, 240, 'cup'],
  toor: ['Toor dal (kandi pappu)', 'dal', 343, 22, 62, 1.5, 15, 2.8, 200, 'cup'], moong: ['Moong dal (pesara pappu)', 'dal', 347, 24, 61, 1.2, 14, 2.8, 200, 'cup'], greengram: ['Whole green gram (pesalu)', 'dal', 334, 23, 60, 1.2, 16, 2.4, 200, 'cup'], urad: ['Urad dal (minapappu)', 'dal', 341, 25, 59, 1.6, 18, 2.6, 200, 'cup'], chana: ['Chana dal (senaga pappu)', 'dal', 360, 21, 60, 5.5, 13, 2.4, 200, 'cup'], masoor: ['Masoor dal', 'dal', 352, 24.6, 63, 1.1, 11, 2.6, 200, 'cup'], chickpea: ['Chickpeas (senagalu)', 'dal', 364, 19.3, 61, 6, 17, 2.2, 200, 'cup'], rajma: ['Rajma', 'dal', 333, 23.6, 60, .8, 15, 2.3, 185, 'cup'], blackeye: ['Black-eyed peas (alasandalu)', 'dal', 336, 23.5, 60, 1.3, 11, 2.3, 170, 'cup'], horsegram: ['Horse gram (ulavalu)', 'dal', 321, 22, 57, .5, 8, 2.3, 190, 'cup'], besan: ['Besan', 'dal', 387, 22, 58, 6.7, 11, 1.6, 92, 'cup'], soya: ['Soya chunks', 'protein', 345, 52, 33, .5, 13, 2.8, 60, 'cup'],
  egg: ['Egg', 'protein', 143, 12.6, .7, 9.5, 0, .95, 50, 'egg'], eggwhite: ['Egg white', 'protein', 52, 10.9, .7, .2, 0, .95, 33, 'white'], chicken: ['Chicken, boneless', 'protein', 120, 22.5, 0, 2.6, 0, .74, 0, ''], chickenbone: ['Chicken with bone', 'protein', 115, 15.5, 0, 5.6, 0, .75, 0, ''], fish: ['Fish (rohu or katla)', 'protein', 110, 18, 0, 4, 0, .8, 0, ''], seerfish: ['Seer fish (vanjaram)', 'protein', 134, 20, 0, 5.8, 0, .8, 0, ''], prawns: ['Prawns, cleaned', 'protein', 85, 20, 0, .5, 0, .75, 0, ''], mutton: ['Mutton, lean', 'protein', 143, 20.5, 0, 6.5, 0, .7, 0, ''], paneer: ['Paneer', 'protein', 295, 18.5, 3, 23, 0, .95, 0, ''], tofu: ['Tofu', 'protein', 120, 13, 3, 7, 1, .95, 0, ''],
  curd: ['Curd', 'dairy', 61, 3.4, 4.7, 3.3, 0, 1, 245, 'cup'], milk: ['Milk, toned', 'dairy', 58, 3.2, 4.7, 3, 0, 1, 240, 'glass'],
  carrot: ['Carrot', 'veg', 41, .9, 9.6, .2, 2.8, .85, 60, 'medium'], cucumber: ['Cucumber', 'veg', 15, .7, 3.6, .1, .5, 1, 200, 'medium'], beans: ['Beans', 'veg', 31, 1.8, 7, .2, 2.7, .9, 100, 'cup'], tomato: ['Tomato', 'veg', 18, .9, 3.9, .2, 1.2, .8, 100, 'medium'], onion: ['Onion', 'veg', 40, 1.1, 9.3, .1, 1.7, .7, 100, 'medium'], potato: ['Potato', 'veg', 77, 2, 17, .1, 2.2, .95, 150, 'medium'], brinjal: ['Brinjal (vankaya)', 'veg', 25, 1, 6, .2, 3, .8, 80, 'medium'], okra: ['Ladies finger (bendakaya)', 'veg', 33, 1.9, 7.5, .2, 3.2, .75, 12, 'piece'], cabbage: ['Cabbage', 'veg', 25, 1.3, 5.8, .1, 2.5, .8, 90, 'cup'], cauli: ['Cauliflower', 'veg', 25, 1.9, 5, .3, 2, .85, 100, 'cup'], spinach: ['Palakura (spinach)', 'veg', 23, 2.9, 3.6, .4, 2.2, .7, 30, 'cup'], gongura: ['Gongura', 'veg', 49, 1, 11, .6, 3, .6, 57, 'cup'], amaranth: ['Thotakura', 'veg', 23, 2.5, 4, .3, 2, .7, 28, 'cup'], methi: ['Methi leaves', 'veg', 49, 4.4, 6, .9, 4, .7, 25, 'cup'], drumstick: ['Drumstick', 'veg', 37, 2.1, 8.5, .2, 3.2, .95, 60, 'piece'], bottle: ['Bottle gourd (sorakaya)', 'veg', 14, .6, 3.4, 0, .5, .8, 120, 'cup'], ridge: ['Ridge gourd (beerakaya)', 'veg', 20, 1.2, 4.4, .2, 1.1, .7, 95, 'cup'], bitter: ['Bitter gourd (kakarakaya)', 'veg', 17, 1, 3.7, .2, 2.8, .75, 120, 'medium'], ivy: ['Dondakaya (tindora)', 'veg', 18, 1.2, 3.1, .1, 1.6, .8, 15, 'piece'], beet: ['Beetroot', 'veg', 43, 1.6, 9.6, .2, 2.8, .9, 100, 'medium'], radish: ['Radish', 'veg', 16, .7, 3.4, .1, 1.6, .9, 100, 'medium'], capsicum: ['Capsicum', 'veg', 20, .9, 4.6, .2, 1.7, .8, 120, 'medium'], peas: ['Green peas', 'veg', 81, 5.4, 14, .4, 5.7, .95, 145, 'cup'], mushroom: ['Mushroom', 'veg', 22, 3.1, 3.3, .3, 1, .65, 70, 'cup'], rawbanana: ['Raw banana (aratikaya)', 'veg', 110, 1.3, 28, .3, 2.3, .9, 130, 'medium'], pumpkin: ['Pumpkin', 'veg', 26, 1, 6.5, .1, .5, .9, 116, 'cup'], sweetpotato: ['Sweet potato', 'veg', 86, 1.6, 20, .1, 3, .95, 130, 'medium'], corn: ['Sweet corn', 'veg', 86, 3.3, 19, 1.4, 2, .95, 145, 'cup'],
  banana: ['Banana', 'fruit', 89, 1.1, 22.8, .3, 2.6, 1, 110, 'medium'], apple: ['Apple', 'fruit', 52, .3, 13.8, .2, 2.4, 1, 180, 'medium'], guava: ['Guava', 'fruit', 68, 2.6, 14.3, 1, 5.4, 1, 120, 'medium'], papaya: ['Papaya', 'fruit', 43, .5, 10.8, .3, 1.7, 1, 145, 'cup'], orange: ['Orange', 'fruit', 47, .9, 11.8, .1, 2.4, 1, 130, 'medium'], pomegranate: ['Pomegranate seeds', 'fruit', 83, 1.7, 18.7, 1.2, 4, 1, 87, 'half cup'], dates: ['Dates', 'fruit', 282, 2.5, 75, .4, 8, 1, 8, 'date'],
  peanut: ['Peanuts', 'nuts', 567, 25.8, 16, 49, 8.5, 1, 146, 'cup'], almond: ['Almonds', 'nuts', 579, 21, 21.6, 50, 12.5, 1, 1.2, 'almond'], sesame: ['Sesame', 'nuts', 573, 17.7, 23, 50, 11.8, 1, 9, 'tablespoon'], coconut: ['Fresh coconut', 'nuts', 354, 3.3, 15, 33, 9, 1, 80, 'cup, grated'], roastchana: ['Roasted chana', 'nuts', 369, 22, 58, 5, 17, 1, 100, 'cup'], fox: ['Flax or chia seeds', 'nuts', 520, 18, 32, 38, 28, 1, 10, 'tablespoon'],
  oil: ['Oil', 'base', 884, 0, 0, 100, 0, 1, 5, 'teaspoon'], ghee: ['Ghee', 'base', 895, 0, 0, 99.5, 0, 1, 5, 'teaspoon'], sugar: ['Sugar', 'base', 387, 0, 100, 0, 0, 1, 4, 'teaspoon'], jaggery: ['Jaggery', 'base', 383, .4, 97, .1, 0, 1, 10, 'small piece'], honey: ['Honey', 'base', 304, .3, 82, 0, 0, 1, 7, 'teaspoon'], lemon: ['Lemon', 'base', 29, 1.1, 9, .3, 2.8, 1, 60, 'lemon'], tamarind: ['Tamarind', 'base', 239, 2.8, 62.5, .6, 5, 1, 10, 'small ball']
};
const ING_G = [['veg', 'Vegetables'], ['protein', 'Eggs, meat, soya, paneer'], ['dal', 'Dals and beans'], ['grain', 'Rice, flour and grains'], ['dairy', 'Curd and milk'], ['nuts', 'Nuts and seeds'], ['fruit', 'Fruit']];
const STAPLE = ['oil', 'ghee', 'sugar', 'jaggery', 'honey', 'lemon', 'tamarind', 'sesame'];                    // always at home, so never listed as missing

// Dishes, for one plate. key | name | part | veg, egg or meat | minutes | grams raw | water added | how to make it
// part: base (rice, roti), main (the protein), side (vegetable), whole (a full plate by itself), extra, snack. b, l, s, d: breakfast, lunch, snack, dinner
const DISH_T = `
price|Rice|base ld|v|20|rice 60|0|Wash the rice. Cook with 2 to 2.5 times water until soft.
pbrown|Brown rice|base ld|v|35|brownrice 60|0|Soak 30 minutes. Cook with 3 times water.
pmillet|Korra (millet) rice|base ld|v|25|millet 60|0|Soak 30 minutes. Cook with 2.5 times water.
chapati|Chapati, 2 pieces|base ldb|v|20|atta 60,oil 3|0|Knead with warm water, rest 15 minutes. Roll 2 thin rounds and roast on a hot tawa.
jrotte|Jowar rotte, 2 pieces|base ld|v|25|jowar 70|0|Mix the flour with hot water, knead, pat into 2 rounds and roast on a tawa.
sangati|Ragi sangati|base ld|v|25|ragi 45,rice 20|100|Cook the rice soft with 300 ml water. Stir in the ragi flour on low heat, cover 5 minutes, shape into a ball.
dosa|Plain dosa, 2 pieces|base bd|v|15|idlibatter 150,oil 5|0|Spread the batter thin on a hot tawa, a few drops of oil around the edge, cook until crisp.
idli|Idli, 3 pieces|base bd|v|15|idlibatter 165|0|Pour into greased moulds and steam 10 to 12 minutes.
pappu|Tomato pappu|main ld|v|30|toor 45,tomato 80,onion 30,oil 5|120|Pressure cook the dal with tomato, onion, chilli and turmeric. Mash, then temper with mustard, cumin and garlic.
palakpappu|Palakura pappu|main ld|v|30|toor 45,spinach 80,onion 30,oil 5|100|Pressure cook the dal with the leaves, chilli and turmeric. Mash and temper with garlic and mustard.
gongpappu|Gongura pappu|main ld|v|30|toor 45,gongura 50,onion 30,oil 5|100|Cook the dal soft. Cook the gongura separately, mix, and temper with garlic and red chilli.
thotapappu|Thotakura pappu|main ld|v|30|toor 45,amaranth 80,onion 30,oil 5|100|Pressure cook the dal with the leaves. Mash and temper with mustard and garlic.
sorapappu|Sorakaya pappu|main ld|v|30|toor 45,bottle 120,onion 30,oil 5|80|Pressure cook the dal with the bottle gourd. Mash lightly and temper.
beerapappu|Beerakaya pesarapappu|main ld|v|25|moong 45,ridge 130,onion 30,oil 5|80|Cook the moong dal soft, add the ridge gourd, simmer 8 minutes and temper with cumin.
dosapappu|Cucumber pappu|main ld|v|30|toor 45,cucumber 120,onion 30,oil 5|80|Pressure cook the dal with peeled cucumber pieces. Mash lightly and temper.
moongtadka|Moong dal tadka|main ld|v|25|moong 50,tomato 60,onion 40,oil 5|150|Cook the dal with turmeric. Fry onion, tomato, garlic and cumin, then mix and simmer 5 minutes.
masoordal|Masoor dal|main ld|v|25|masoor 50,tomato 60,onion 40,oil 5|150|Cook the dal with turmeric. Fry onion, tomato and garlic, then mix and simmer 5 minutes.
sambar|Vegetable sambar|main ldb|v|35|toor 40,drumstick 40,carrot 40,onion 40,tomato 50,oil 5|200|Cook the dal. Boil the vegetables in tamarind water with sambar powder, add the dal, simmer 8 minutes and temper.
msambar|Mullangi (radish) sambar|main ld|v|35|toor 40,radish 100,onion 30,tomato 50,oil 5|200|Cook the dal. Boil radish in tamarind water with sambar powder, add the dal, simmer and temper.
gsambar|Pumpkin sambar|main ld|v|35|toor 40,pumpkin 100,onion 30,tomato 50,oil 5|180|Cook the dal. Boil pumpkin in tamarind water with sambar powder, add the dal, simmer and temper.
chanamasala|Chana masala|main ldb|v|40|chickpea 55,onion 60,tomato 80,oil 6|120|Soak overnight and pressure cook. Fry onion, ginger, garlic, tomato and spices, add the chickpeas, simmer 10 minutes.
rajmac|Rajma curry|main ld|v|45|rajma 55,onion 60,tomato 80,oil 6|120|Soak overnight and pressure cook well until soft. Fry onion, tomato and spices, add rajma, simmer 10 minutes.
alasand|Alasandala curry|main ld|v|35|blackeye 55,onion 50,tomato 70,oil 6|100|Soak 4 hours and pressure cook. Fry onion, tomato and spices, add the peas and simmer.
greengravy|Pesala curry (green gram)|main ldb|v|35|greengram 55,onion 50,tomato 70,oil 5|120|Soak 4 hours and pressure cook. Fry onion, tomato, garlic and spices, add the gram and simmer.
ulava|Ulavacharu|main ld|v|60|horsegram 50,onion 40,oil 6|180|Soak overnight and pressure cook 8 whistles. Boil the water with tamarind and spices until thick, then temper.
soyacurry|Soya chunks curry|main ld|v|25|soya 40,onion 60,tomato 80,oil 6|100|Soak the chunks in hot water 10 minutes and squeeze. Fry onion, tomato and spices, add the chunks, simmer 8 minutes.
soyafry|Soya chunks fry|main ld|v|25|soya 40,onion 70,capsicum 60,oil 8|0|Soak and squeeze the chunks. Fry with onion, capsicum, ginger, garlic and pepper until dry.
palakpaneer|Palak paneer|main ld|v|30|paneer 80,spinach 150,onion 50,tomato 40,oil 4|40|Boil and grind the spinach. Fry onion, tomato and spices, add the spinach and paneer, simmer 5 minutes.
paneerbhurji|Paneer bhurji|main ldb|v|15|paneer 90,onion 60,tomato 60,capsicum 40,oil 4|0|Fry onion, tomato and capsicum with spices. Crumble in the paneer and cook 4 minutes.
paneerpeas|Paneer and peas curry|main ld|v|30|paneer 80,peas 60,onion 50,tomato 90,oil 5|80|Fry onion, tomato and spices. Add peas, water and paneer, simmer 8 minutes.
tofubhurji|Tofu bhurji|main ldb|v|15|tofu 150,onion 60,tomato 60,oil 5|0|Fry onion and tomato with spices. Crumble in the tofu and cook 5 minutes.
mushcurry|Mushroom curry with chana|main ld|v|25|mushroom 150,chickpea 30,onion 60,tomato 70,oil 6|60|Fry onion, tomato and spices. Add mushrooms and boiled chickpeas, cook 10 minutes.
eggcurry|Egg curry, 2 eggs|main ld|e|25|egg 100,onion 70,tomato 90,oil 6|80|Boil and peel the eggs. Fry onion, tomato and spices, add a little water and the eggs, simmer 6 minutes.
egg3curry|Egg curry, 2 eggs and 2 whites|main ld|e|25|egg 100,eggwhite 66,onion 70,tomato 90,oil 6|80|Boil and peel. Fry onion, tomato and spices, add water and the eggs, simmer 6 minutes.
eggbhurji|Egg bhurji, 3 eggs|main ldb|e|12|egg 150,onion 60,tomato 50,oil 5|0|Fry onion, chilli and tomato. Break in the eggs and stir until set.
eggtomato|Tomato egg curry|main ldb|e|20|egg 100,tomato 150,onion 60,oil 6|0|Cook onion and tomato soft with spices. Break the eggs on top, cover 4 minutes.
omelette|Omelette, 2 eggs|main bd|e|8|egg 100,onion 40,tomato 30,oil 4|0|Beat the eggs with onion, chilli and salt. Cook on both sides in a hot pan.
boiledegg|Boiled eggs, 2|main bsd|e|12|egg 100|0|Boil 9 minutes, cool in water and peel.
chickencurry|Andhra chicken curry|main ld|m|40|chicken 130,onion 70,tomato 70,oil 7|80|Marinate with curd, chilli, turmeric and salt. Fry onion, ginger, garlic and tomato, add chicken, cook covered 20 minutes.
chickbonecurry|Chicken curry with bone|main ld|m|45|chickenbone 200,onion 70,tomato 70,oil 6|80|Marinate 20 minutes. Fry onion, ginger, garlic and tomato, add chicken, cook covered 25 minutes. Weigh it with the bone.
chickenfry|Chicken fry|main ld|m|35|chicken 140,onion 50,oil 8|0|Marinate with chilli, garam masala and lemon. Fry onion and curry leaves, add chicken, cook covered, then dry on high heat.
pepperchicken|Pepper chicken|main ld|m|30|chicken 140,onion 60,capsicum 50,oil 7|0|Fry onion, ginger and garlic. Add chicken, cook covered 15 minutes, finish with crushed pepper and capsicum.
gongurachicken|Gongura chicken|main ld|m|40|chicken 130,gongura 50,onion 70,oil 8|60|Cook the gongura to a paste. Cook chicken with onion and spices, add the paste and simmer 5 minutes.
palakchicken|Palak chicken|main ld|m|35|chicken 130,spinach 120,onion 60,tomato 40,oil 6|40|Boil and grind the spinach. Cook chicken with onion, tomato and spices, add the spinach and simmer.
fishcurry|Chepala pulusu (fish curry)|main ld|m|35|fish 160,onion 60,tomato 60,oil 8|150|Boil tamarind water with onion, tomato, chilli and salt until thick. Add the fish, simmer 10 minutes, do not stir.
fishfry|Tawa fish|main ld|m|20|seerfish 140,oil 7|0|Coat with chilli, turmeric, lemon and salt for 15 minutes. Cook 4 minutes on each side on a tawa.
prawncurry|Prawn curry|main ld|m|25|prawns 150,onion 70,tomato 80,oil 7|60|Fry onion, tomato and spices. Add prawns and cook only 6 to 8 minutes.
prawnbottle|Prawns with sorakaya|main ld|m|30|prawns 130,bottle 150,onion 50,tomato 40,oil 7|40|Cook the bottle gourd with onion and tomato. Add prawns, cook 7 minutes.
muttoncurry|Mutton curry, lean|main ld|m|60|mutton 130,onion 70,tomato 70,oil 6|100|Pressure cook the mutton with turmeric, ginger and garlic, 5 whistles. Simmer in fried onion, tomato and spices.
keema|Mutton keema with peas|main ld|m|35|mutton 120,peas 50,onion 60,tomato 60,oil 5|50|Fry onion, ginger, garlic and tomato. Add keema and peas, cook covered 20 minutes.
carrotbeans|Carrot and beans poriyal|side ld|v|15|carrot 80,beans 80,coconut 8,oil 4|0|Temper mustard and curry leaves, add the vegetables, a splash of water, cover 8 minutes, finish with coconut.
carrotfry|Carrot fry|side ld|v|12|carrot 150,onion 30,oil 4|0|Temper mustard and cumin, add grated or diced carrot, cover and cook 8 minutes.
beansfry|Beans fry|side ld|v|15|beans 150,coconut 8,oil 4|0|Steam or boil the beans, then toss in tempering with coconut.
cabbagefry|Cabbage poriyal|side ld|v|12|cabbage 160,chana 8,oil 4|0|Temper mustard and chana dal, add shredded cabbage, cook covered 8 minutes.
caulifry|Cauliflower fry|side ld|v|18|cauli 160,onion 40,oil 6|0|Boil the florets 3 minutes, drain, then fry with onion, chilli and garam masala.
bendi|Bendakaya fry|side ld|v|20|okra 150,onion 30,oil 7|0|Wipe dry before cutting. Fry open on medium heat without water until it stops sticking.
vankaya|Vankaya curry|side ld|v|20|brinjal 160,onion 50,tomato 40,oil 7|0|Fry onion, add brinjal and tomato, cook covered with chilli and coriander powder.
dondafry|Dondakaya fry|side ld|v|25|ivy 160,oil 6,peanut 6|0|Slice thin, cook covered till soft, then dry on high heat with peanut and chilli powder.
kakarafry|Kakarakaya fry|side ld|v|25|bitter 140,onion 50,oil 7|0|Salt the slices 10 minutes and squeeze. Fry slowly with onion until crisp.
beetfry|Beetroot poriyal|side ld|v|15|beet 150,coconut 8,oil 4|0|Temper mustard, add diced beetroot and a splash of water, cover 10 minutes, finish with coconut.
beerafry|Beerakaya curry|side ld|v|15|ridge 200,onion 40,oil 5|0|Temper cumin, add onion and ridge gourd, cook covered in its own water.
sorafry|Sorakaya curry with milk|side ld|v|20|bottle 200,milk 40,onion 30,oil 4|0|Cook the bottle gourd soft with onion and chilli. Add milk at the end, off the heat.
palakfry|Palakura fry|side ld|v|10|spinach 150,onion 40,moong 10,oil 4|0|Soak the moong dal 15 minutes. Temper garlic, add onion, dal and leaves, cook until dry.
thotafry|Thotakura fry|side ld|v|10|amaranth 150,onion 40,oil 4|0|Temper garlic and red chilli, add onion and leaves, cook 7 minutes.
capsicurry|Capsicum besan fry|side ld|v|15|capsicum 130,besan 12,onion 30,oil 5|0|Fry onion and capsicum, sprinkle besan and spices, cook until it smells roasted.
drumcurry|Drumstick tomato curry|side ld|v|25|drumstick 120,tomato 100,onion 50,oil 5|40|Fry onion and tomato, add drumstick and water, cook covered 12 minutes.
aratifry|Aratikaya fry|side ld|v|20|rawbanana 130,oil 6|0|Boil the pieces with turmeric until just soft. Fry with mustard and curry leaves.
alufry|Potato fry|side ld|v|20|potato 130,oil 6|0|Boil or dice small, fry with mustard, turmeric and chilli until golden.
peascarrot|Carrot and peas|side ld|v|12|carrot 90,peas 60,oil 4|0|Temper cumin, add the vegetables with a splash of water, cover 8 minutes.
mushfry|Mushroom pepper fry|side ld|v|12|mushroom 180,onion 50,oil 5|0|Fry onion and garlic, add mushrooms on high heat until dry, finish with pepper.
methifry|Methi and potato|side ld|v|20|methi 80,potato 80,oil 5|0|Fry diced potato until almost done, add methi leaves and cook 6 minutes.
kachumber|Cucumber, carrot and tomato salad|side ld|v|5|cucumber 120,carrot 50,tomato 50,onion 20|0|Chop, add lemon, salt and pepper.
cucuraita|Cucumber raita|extra ld|v|5|curd 100,cucumber 80|0|Grate the cucumber, squeeze lightly, mix with curd, salt and cumin.
curdcup|Curd|extra lbd|v|0|curd 120|0|Serve as it is.
majjiga|Majjiga (buttermilk)|extra lsd|v|3|curd 80|150|Whisk curd with water, salt, ginger and curry leaves.
cucumberplain|Cucumber slices|extra lsd|v|2|cucumber 100|0|Wash, slice and sprinkle a little salt.
eggwhites|Boiled egg whites, 3|extra ldbs|e|12|eggwhite 100|0|Boil 9 minutes, peel, and leave out the yolks.
rasam|Tomato rasam|extra ld|v|15|tomato 80,toor 8,oil 3|200|Boil tomato in tamarind water with rasam powder, add a little cooked dal, temper with mustard and garlic.
peanutchut|Peanut chutney|extra b|v|8|peanut 18,oil 2|30|Roast the peanuts, grind with green chilli, tamarind, salt and water, then temper.
tomatochut|Tomato chutney|extra bd|v|12|tomato 80,onion 30,oil 4|0|Cook tomato, onion and chilli soft, grind and temper.
coconutchut|Coconut chutney|extra b|v|8|coconut 22,roastchana 8,oil 2|30|Grind coconut, roasted chana, green chilli and salt with water, then temper.
pesarattu|Pesarattu, 2 pieces|whole bd|v|20|greengram 70,rice 10,onion 30,oil 6|0|Soak 5 hours, grind with ginger and green chilli. Spread on a hot tawa, top with onion, cook until crisp.
moongdosa|Moong dal chilla, 2 pieces|whole bd|v|20|moong 65,onion 30,tomato 30,oil 5|0|Soak 2 hours, grind, mix in the vegetables and cook like a dosa.
besanchilla|Besan chilla, 2 pieces|whole bd|v|15|besan 60,onion 30,tomato 30,oil 5|0|Whisk besan with water, vegetables, chilli and cumin. Cook on both sides.
adai|Adai (mixed dal dosa), 2 pieces|whole bd|v|20|rice 25,toor 20,chana 20,urad 10,onion 25,oil 6|0|Soak 4 hours, grind coarsely with red chilli and ginger. Spread thick and cook slowly.
eggdosa|Egg dosa, 2 pieces|whole bd|e|15|idlibatter 150,egg 100,onion 20,oil 5|0|Spread the batter, break an egg on each dosa, spread it, sprinkle pepper and cook covered.
upma|Vegetable upma|whole bd|v|20|rava 60,carrot 30,beans 30,peas 20,onion 30,oil 7|0|Roast the rava. Temper, cook the vegetables in 180 ml water, pour in the rava while stirring, cover 3 minutes.
semiyaupma|Semiya upma with peanuts|whole bd|v|15|vermi 60,carrot 30,peas 30,onion 30,peanut 12,oil 6|0|Roast the semiya. Temper with peanuts, cook the vegetables in 150 ml water, add semiya, cover until dry.
pohaup|Poha with peanuts|whole bs|v|12|poha 60,onion 40,peanut 15,peas 30,oil 6|0|Rinse the poha and drain. Temper with peanuts and onion, add peas, mix in the poha, cover 2 minutes.
ragijava|Ragi java with curd|whole b|v|10|ragi 35,curd 120,onion 20|250|Mix ragi in cold water, cook 6 minutes while stirring, cool and whisk in the curd and salt.
oatsmilk|Oats with milk and banana|whole b|v|7|oats 50,milk 250,banana 80,almond 10|50|Cook the oats in milk and water 4 minutes. Top with banana and almonds.
oatsmuesli|Oats with muesli|whole b|v|5|oats 40,muesli 30,milk 200|0|Pour warm milk over both and let it stand 3 minutes.
oatsupma|Oats upma with egg|whole bd|e|15|oats 50,egg 100,carrot 40,beans 40,onion 30,oil 5|80|Roast the oats. Cook the vegetables with a little water, add oats, and mix in scrambled eggs.
breadomelette|Bread omelette|whole bsd|e|10|bread 60,egg 100,onion 30,tomato 30,oil 4|0|Make a 2-egg omelette with onion and tomato and fold it into 2 slices of toasted bread.
paneersand|Paneer sandwich|whole bsd|v|12|bread 60,paneer 60,cucumber 40,tomato 30,oil 2|0|Mash paneer with pepper and salt, fill 2 slices with cucumber and tomato, toast.
sproutbowl|Sprouts bowl|whole bs|v|8|greengram 45,cucumber 60,tomato 50,onion 20,peanut 10|0|Steam the sprouts 5 minutes. Mix with the vegetables, lemon and peanuts.
eggrice|Egg fried rice|whole ld|e|20|rice 60,egg 120,carrot 40,beans 40,cabbage 40,onion 30,oil 7|0|Use cooled cooked rice. Scramble the eggs, fry the vegetables on high heat, add rice, pepper and salt.
chickenrice|Chicken fried rice|whole ld|m|25|rice 60,chicken 110,egg 50,carrot 40,beans 40,cabbage 40,oil 7|0|Cook the chicken strips, set aside. Fry vegetables on high heat, add egg, rice and chicken.
chickenpulao|Chicken pulao|whole ld|m|40|rice 65,chicken 130,onion 60,tomato 40,curd 30,oil 7|0|Fry whole spices and onion, add chicken, curd and spices for 8 minutes, add soaked rice and 1.5 times water, cook covered.
eggbiryani|Egg pulao|whole ld|e|35|rice 65,egg 150,onion 60,tomato 40,curd 40,oil 7|0|Fry whole spices, onion, tomato and curd. Add soaked rice and water, cook covered, and add boiled eggs.
soyapulao|Soya pulao|whole ld|v|30|rice 60,soya 35,carrot 40,peas 30,onion 50,oil 7|0|Soak and squeeze the soya. Fry spices, onion, vegetables and soya, add rice and 2 times water, cook covered.
vegpulao|Vegetable pulao with paneer|whole ld|v|30|rice 60,paneer 70,carrot 40,beans 40,peas 30,onion 40,oil 5|0|Fry spices and onion, add vegetables and soaked rice, cook with 2 times water, mix in the paneer.
pongal|Ven pongal|whole bd|v|25|rice 45,moong 35,ghee 6|150|Pressure cook rice and roasted moong dal with 4 times water. Temper with ghee, pepper, cumin and ginger.
khichdi|Vegetable khichdi|whole ld|v|25|rice 45,moong 45,carrot 40,beans 40,tomato 40,ghee 5|180|Pressure cook everything with turmeric and 4 times water, 3 whistles. Finish with ghee and cumin.
bisibele|Bisi bele bath|whole ld|v|40|rice 45,toor 40,carrot 40,beans 40,peas 25,onion 30,oil 6|180|Cook rice and dal soft. Boil vegetables in tamarind water with the spice powder, mix and simmer 6 minutes.
curdrice|Curd rice with carrot and cucumber|whole ld|v|20|rice 50,curd 200,milk 40,carrot 30,cucumber 60,oil 3|0|Cook the rice soft and cool it. Mix with curd and milk, add the vegetables and temper with mustard and ginger.
lemonrice|Lemon rice with peanuts|whole ld|v|20|rice 60,peanut 22,chana 6,oil 6|0|Temper peanuts, chana dal, chilli and curry leaves with turmeric. Mix into cooled rice with lemon juice.
tomatorice|Tomato rice with egg|whole ld|e|25|rice 60,tomato 120,egg 100,onion 40,oil 6|0|Cook onion, tomato and spices to a paste. Mix in cooked rice and serve with 2 boiled eggs.
chickensalad|Chicken and vegetable bowl|whole ld|m|25|chicken 150,cucumber 100,carrot 60,tomato 60,chickpea 25,oil 5|0|Grill or pan cook the chicken with pepper and lemon. Mix with the vegetables and boiled chickpeas.
chanachaat|Boiled chana chaat|snack s|v|10|chickpea 40,onion 25,tomato 40,cucumber 40|0|Mix boiled chickpeas with chopped vegetables, lemon and chaat masala.
rchana|Roasted chana|snack s|v|0|roastchana 35|0|Eat as it is, with a glass of water.
guggillu|Guggillu (boiled peanuts and gram)|snack s|v|30|greengram 25,peanut 12,coconut 5,oil 2|0|Boil the soaked gram, temper with mustard and chilli, mix in peanuts and coconut.
milkbanana|Milk and banana|snack sb|v|2|milk 200,banana 100|0|Eat together, or blend without sugar.
peanutbanana|Banana and peanuts|snack s|v|0|banana 100,peanut 15|0|Eat together.
fruitcurd|Curd with fruit|snack sb|v|3|curd 150,papaya 100,fox 8|0|Top the curd with fruit and seeds.
guavaroast|Guava and almonds|snack s|v|0|guava 120,almond 12|0|Eat together.
eggsnack|2 boiled eggs and cucumber|snack s|e|12|egg 100,cucumber 80|0|Boil 9 minutes, peel, add pepper.
sprouts|Moong sprouts with lemon|snack s|v|5|greengram 35,onion 20,tomato 30|0|Steam the sprouts 3 minutes, mix with onion, tomato, lemon and salt.
sweetp|Boiled sweet potato and milk|snack sb|v|20|sweetpotato 120,milk 150|0|Boil or steam the sweet potato, and have it with milk.
corncup|Sweet corn cup|snack s|v|8|corn 120,peanut 8|0|Boil the corn, add pepper, lemon and peanuts.`;
const DISH = Object.fromEntries(DISH_T.trim().split('\n').map(l => { const [k, n, p, v, m, g, w, how] = l.split('|'), [part, when] = p.split(' '); return [k, { k, n, part, when, v, m: +m, ing: g.split(',').map(x => { const [a, b] = x.split(' '); return [a, +b] }), w: +w, how }] }));

// Ready food: things you eat as they come, outside or from a packet. name | grams in one | its name | kcal, protein, carbs, fat for one
const READY = `Idli|45|piece|60 1.9 12.5 .3
Plain dosa|75|piece|135 3.3 23 3.2
Masala dosa|180|piece|310 6.5 46 11
Medu vada|45|piece|130 4 13 6.8
Mysore bonda|35|piece|105 2.3 13 5
Puri|25|piece|95 1.6 11 5
Chapati|40|piece|110 3.4 20 1.8
Parotta|80|piece|260 5 36 11
Naan|90|piece|265 8 46 5
Rice, cooked|150|cup|193 4 42 .4
Curd rice|200|cup|215 6.5 33 6
Pulihora (tamarind rice)|180|cup|300 5.5 47 10
Sambar|200|bowl|110 5.5 16 3
Rasam|200|bowl|45 1.8 6.5 1.6
Plain dal|180|bowl|160 9 22 4
Chicken biryani, restaurant|400|plate|680 33 74 28
Mutton biryani, restaurant|400|plate|740 32 73 36
Egg biryani, restaurant|380|plate|610 21 76 24
Veg biryani|350|plate|500 11 76 17
Veg meals, hotel|650|plate|850 24 140 21
Chicken 65|150|plate|330 28 13 18
Chicken fried rice, hotel|350|plate|600 24 75 22
Veg noodles, hotel|300|plate|430 10 63 15
Shawarma roll|220|roll|480 25 45 22
Egg puff|80|piece|250 6.5 21 16
Veg puff|75|piece|235 4 24 14
Samosa|80|piece|250 4 27 14
Mirchi bajji|60|piece|150 3 17 8
Pani puri|120|plate of 6|190 4 30 6
Bhel puri|150|plate|270 7 44 7
Pav bhaji|300|plate|460 11 65 17
Vada pav|140|piece|300 7 43 11
Veg burger|150|piece|330 9 45 13
Chicken burger|170|piece|420 19 42 19
Pizza slice|105|slice|280 12 34 11
Maggi noodles|70|packet|310 6.5 45 11.500
Tea with milk and sugar|150|cup|75 2 11 2.3
Tea without sugar|150|cup|42 2 3 2.3
Coffee with milk and sugar|150|cup|85 2.3 12 2.8
Black coffee|200|cup|3 .3 0 0
Milk with Boost or Horlicks|220|glass|190 8 26 6
Buttermilk|200|glass|35 2 3 1.500
Sweet lassi|250|glass|205 6 30 7
Coconut water|250|glass|45 1 9 .5
Sugarcane juice|250|glass|180 .5 45 0
Soft drink|250|glass|105 0 26.500 0
Marie biscuit|5.500|piece|25 .4 4.200 .6
Cream biscuit|12|piece|60 .6 8.500 2.700
Good Day biscuit|10|piece|50 .6 6.500 2.400
Rusk|10|piece|41 1 7.500 .8
Potato chips|30|small packet|162 2 16 10
Murukku|20|piece|104 1.800 11 5.700
Mixture|30|handful|160 3.500 14 10
Gulab jamun|50|piece|160 2 25 6
Mysore pak|35|piece|190 2 18 12
Laddu|40|piece|185 2.600 23 9.500
Palli chikki|25|piece|130 3.700 13 7.500
Milk chocolate|25|small bar|134 1.900 15 7.400
Ice cream|70|scoop|145 2.500 17 7.500
Whey protein|30|scoop|120 24 3 1.500
Peanut butter|16|tablespoon|95 4 3.500 8
Pickle|10|teaspoon|18 .1 .8 1.700
Butter|7|pat|50 .1 0 5.700
Papad, roasted|10|piece|33 2.200 5.500 .3
Payasam|150|cup|240 5 38 8
Mango|200|medium|120 1.600 30 .8
Watermelon|280|slice|84 1.700 21 .4
Grapes|100|cup|69 .7 18 .2
Sapota|100|medium|83 .4 20 1.100
Custard apple|150|medium|140 3 35 .9
Pineapple|165|cup|82 .9 22 .2`.split('\n').map((l, i) => { const [n, g, u, v] = l.split('|'), [k, p, c, f] = v.split(' ').map(Number); return { id: 'r' + i, n, g: +g, u, k, p, c, f } });
