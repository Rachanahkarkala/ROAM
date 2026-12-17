"""Curated places. Coordinates are approximate (suitable for planning, not navigation).
Fees are approximate adult USD (blank = verify); hours are deliberately not asserted."""
# slug|name|state|lat|lon|cost_index|wiki|blurb
CITIES = """
new-york|New York City|NY|40.7580|-73.9855|1.55|New York City|Five boroughs of skyline, neighbourhoods and round-the-clock energy
buffalo|Buffalo & Niagara|NY|42.8864|-78.8784|0.95|Buffalo, New York|Gateway to Niagara Falls and grand early-1900s architecture
los-angeles|Los Angeles|CA|34.0522|-118.2437|1.35|Los Angeles|Studios, beaches and food from everywhere
san-francisco|San Francisco|CA|37.7749|-122.4194|1.50|San Francisco|Fog, hills, bay views and storied neighbourhoods
san-diego|San Diego|CA|32.7157|-117.1611|1.20|San Diego|Easy beaches, a great park and border flavors
fresno|Fresno & Sierra Gateway|CA|36.7378|-119.7871|0.95|Fresno, California|Practical base for Yosemite and Sequoia
las-vegas|Las Vegas|NV|36.1147|-115.1728|1.05|Las Vegas|Neon spectacle with desert wilderness next door
miami|Miami|FL|25.7617|-80.1918|1.30|Miami|Art Deco, Latin rhythms and warm water
orlando|Orlando|FL|28.5383|-81.3792|1.05|Orlando, Florida|Theme park capital with springs nearby
chicago|Chicago|IL|41.8781|-87.6298|1.20|Chicago|Architecture, lakefront and blues
seattle|Seattle|WA|47.6062|-122.3321|1.30|Seattle|Markets, ferries and mountain horizons
boston|Boston|MA|42.3601|-71.0589|1.40|Boston|Revolutionary history on walkable streets
washington-dc|Washington, D.C.|DC|38.9072|-77.0369|1.30|Washington, D.C.|Monuments and free world-class museums
new-orleans|New Orleans|LA|29.9511|-90.0715|1.05|New Orleans|Jazz, Creole cooking and wrought-iron balconies
nashville|Nashville|TN|36.1627|-86.7816|1.15|Nashville, Tennessee|Honky-tonks and songwriter rooms
knoxville|Knoxville & Smokies|TN|35.9606|-83.9207|0.90|Knoxville, Tennessee|Base for the Great Smoky Mountains
austin|Austin|TX|30.2672|-97.7431|1.10|Austin, Texas|Live music, barbecue and swimming holes
san-antonio|San Antonio|TX|29.4241|-98.4936|0.90|San Antonio|Missions and the River Walk
houston|Houston|TX|29.7604|-95.3698|0.95|Houston|Space history and a global table
honolulu|Honolulu|HI|21.3069|-157.8583|1.45|Honolulu|Surf, history and island food
anchorage|Anchorage|AK|61.2181|-149.9003|1.25|Anchorage, Alaska|Wilderness at the city limits
phoenix|Phoenix|AZ|33.4484|-112.0740|1.00|Phoenix, Arizona|Desert gardens and resort sunsets
flagstaff|Flagstaff|AZ|35.1983|-111.6513|0.95|Flagstaff, Arizona|Mountain town near the Grand Canyon
denver|Denver|CO|39.7392|-104.9903|1.15|Denver|Mile-high base for the Rockies
salt-lake-city|Salt Lake City|UT|40.7608|-111.8910|1.00|Salt Lake City|Peaks within half an hour of downtown
moab|Moab|UT|38.5733|-109.5498|1.10|Moab, Utah|Red-rock adventure hub
portland-or|Portland|OR|45.5152|-122.6784|1.15|Portland, Oregon|Gardens, books and food carts
atlanta|Atlanta|GA|33.7490|-84.3880|1.00|Atlanta|Civil Rights landmarks and green neighbourhoods
savannah|Savannah|GA|32.0809|-81.0912|1.00|Savannah, Georgia|Oak-shaded historic squares
charleston|Charleston|SC|32.7765|-79.9311|1.15|Charleston, South Carolina|Lowcountry architecture and dining
philadelphia|Philadelphia|PA|39.9526|-75.1652|1.10|Philadelphia|Founding-era streets and great art
santa-fe|Santa Fe|NM|35.6870|-105.9378|1.05|Santa Fe, New Mexico|Adobe, galleries and chile
jackson-wy|Jackson|WY|43.4799|-110.7624|1.40|Jackson, Wyoming|Tetons and Yellowstone base
rapid-city|Rapid City|SD|44.0805|-103.2310|0.90|Rapid City, South Dakota|Black Hills and Badlands base
kalispell|Kalispell|MT|48.1920|-114.3168|1.10|Kalispell, Montana|Glacier National Park base
detroit|Detroit|MI|42.3314|-83.0458|0.95|Detroit|Motown, murals and design
minneapolis|Minneapolis|MN|44.9778|-93.2650|1.00|Minneapolis|Lakes, theatres and parks
st-louis|St. Louis|MO|38.6270|-90.1994|0.90|St. Louis|The Arch and free city institutions
louisville|Louisville|KY|38.2527|-85.7585|0.95|Louisville, Kentucky|Bourbon trail and derby heritage
portland-me|Portland, Maine|ME|43.6591|-70.2568|1.20|Portland, Maine|Working waterfront and lobster
burlington|Burlington|VT|44.4759|-73.2121|1.10|Burlington, Vermont|Lakefront college town
birmingham|Birmingham|AL|33.5186|-86.8104|0.85|Birmingham, Alabama|Civil Rights history and a strong food scene
little-rock|Little Rock|AR|34.7465|-92.2896|0.85|Little Rock, Arkansas|Riverfront capital and Ozark gateway
hartford|Hartford|CT|41.7658|-72.6734|1.05|Hartford, Connecticut|Insurance-era architecture and literary landmarks
wilmington|Wilmington|DE|39.7391|-75.5398|1.00|Wilmington, Delaware|Brandywine estates and riverfront
boise|Boise|ID|43.6150|-116.2023|0.95|Boise, Idaho|Greenbelt trails and Basque Block
indianapolis|Indianapolis|IN|39.7684|-86.1581|0.90|Indianapolis|Canal walks and racing heritage
des-moines|Des Moines|IA|41.5868|-93.6250|0.85|Des Moines, Iowa|Farmers market and sculpture park
wichita|Wichita|KS|37.6872|-97.3301|0.85|Wichita, Kansas|Prairie city with river museums
baltimore|Baltimore|MD|39.2904|-76.6122|1.05|Baltimore|Harbor neighbourhoods and crab houses
jackson-ms|Jackson|MS|32.2988|-90.1848|0.80|Jackson, Mississippi|Blues trail and Civil Rights museums
omaha|Omaha|NE|41.2565|-95.9345|0.85|Omaha, Nebraska|Old Market and a great zoo
manchester-nh|Manchester, N.H.|NH|42.9956|-71.4548|1.00|Manchester, New Hampshire|Mill-city base for the White Mountains
newark|Newark & North Jersey|NJ|40.7357|-74.1724|1.10|Newark, New Jersey|Cherry blossoms, museums and Portuguese dining
asheville|Asheville|NC|35.5951|-82.5515|1.10|Asheville, North Carolina|Arts town on the Blue Ridge
bismarck|Bismarck|ND|46.8083|-100.7837|0.85|Bismarck, North Dakota|Missouri River capital and badlands gateway
cleveland|Cleveland|OH|41.4993|-81.6944|0.90|Cleveland|Lakefront music and museums
oklahoma-city|Oklahoma City|OK|35.4676|-97.5164|0.85|Oklahoma City|Bricktown, Route 66 and Native heritage
providence|Providence|RI|41.8240|-71.4128|1.10|Providence, Rhode Island|Colonial streets and art-school energy
richmond|Richmond|VA|37.5407|-77.4360|1.00|Richmond, Virginia|River rapids, murals and history
charleston-wv|Charleston, W.Va.|WV|38.3498|-81.6326|0.85|Charleston, West Virginia|Capitol dome and gorge country
milwaukee|Milwaukee|WI|43.0389|-87.9065|0.95|Milwaukee|Lakefront architecture and breweries
"""
# city|name|state|lat|lon|categories(;)|hours|fee|wiki|description
PLACES = """
new-york|Central Park|NY|40.7829|-73.9654|Natural wonders;Sightseeing|3|0|Central Park|Olmsted and Vaux's 843-acre landscape of lawns, lakes and rambles
new-york|The Metropolitan Museum of Art|NY|40.7794|-73.9632|Museums;Architecture|3.5|30|Metropolitan Museum of Art|Five thousand years of art under one roof
new-york|Statue of Liberty & Ellis Island|NY|40.6892|-74.0445|Historical landmarks|4|26|Statue of Liberty|Ferry to the harbor icon and immigration museum
new-york|Brooklyn Bridge walk|NY|40.7061|-73.9969|Architecture;Sightseeing|1.5|0|Brooklyn Bridge|Gothic towers and skyline views on foot
new-york|Broadway show in Times Square|NY|40.7590|-73.9845|Entertainment|3|120|Broadway theatre|An evening in the theatre district
new-york|The High Line|NY|40.7480|-74.0048|Architecture;Sightseeing|1.5|0|High Line|Elevated rail line turned garden promenade
buffalo|Niagara Falls State Park|NY|43.0828|-79.0742|Natural wonders;Adventure|5|0|Niagara Falls|Thundering cataracts seen from the oldest U.S. state park
buffalo|Darwin Martin House|NY|42.9362|-78.8479|Architecture|2|25|Darwin D. Martin House|A major Frank Lloyd Wright Prairie complex
los-angeles|Griffith Observatory|CA|34.1184|-118.3004|Sightseeing;Museums|2|0|Griffith Observatory|City panoramas and astronomy at dusk
los-angeles|Getty Center|CA|34.0780|-118.4741|Museums;Architecture|3|0|Getty Center|Hilltop art and gardens in travertine
los-angeles|Santa Monica Pier & beach|CA|34.0094|-118.4973|Beaches;Entertainment|3|0|Santa Monica Pier|Boardwalk rides where Route 66 meets the sea
los-angeles|Universal Studios Hollywood|CA|34.1381|-118.3534|Entertainment|8|120|Universal Studios Hollywood|Working studio lot and theme park
san-francisco|Golden Gate Bridge & Presidio|CA|37.8199|-122.4783|Architecture;Sightseeing|3|0|Golden Gate Bridge|Walk the span, then explore the headland park
san-francisco|Alcatraz Island|CA|37.8267|-122.4230|Historical landmarks;Museums|3.5|47|Alcatraz Island|Federal prison and Indigenous occupation history
san-francisco|Muir Woods|CA|37.8970|-122.5811|Natural wonders;Adventure|3|15|Muir Woods National Monument|Coast redwoods north of the city
san-francisco|Ferry Building & Embarcadero|CA|37.7955|-122.3937|Food;Shopping|2|0|San Francisco Ferry Building|Market hall on the bay
san-diego|Balboa Park|CA|32.7341|-117.1446|Museums;Architecture|4|0|Balboa Park (San Diego)|Spanish Revival museums and gardens
san-diego|La Jolla Cove|CA|32.8504|-117.2729|Beaches;Adventure|3|0|La Jolla|Sea lions, snorkeling and sandstone coves
fresno|Yosemite Valley|CA|37.7456|-119.5936|National parks;Natural wonders;Mountains;Adventure|9|35|Yosemite National Park|Granite walls and waterfalls
fresno|Sequoia National Park|CA|36.4864|-118.5658|National parks;Natural wonders|8|35|Sequoia National Park|Home of the General Sherman tree
las-vegas|The Strip after dark|NV|36.1147|-115.1728|Entertainment;Architecture|3|0|Las Vegas Strip|Fountains, facades and people-watching
las-vegas|Red Rock Canyon|NV|36.1357|-115.4272|Natural wonders;Adventure;Mountains|4|20|Red Rock Canyon National Conservation Area|Scenic loop and sandstone hikes
las-vegas|Hoover Dam|NV|36.0161|-114.7377|Historical landmarks;Architecture|4|10|Hoover Dam|Depression-era engineering on the Colorado
las-vegas|The Neon Museum|NV|36.1771|-115.1353|Museums;Photography|1.5|20|Neon Museum|Retired signs from vintage Vegas
miami|South Beach & Art Deco district|FL|25.7826|-80.1341|Beaches;Architecture|4|0|South Beach|Pastel facades beside broad sand
miami|Everglades National Park|FL|25.3950|-80.5830|National parks;Natural wonders;Adventure|6|35|Everglades National Park|Sawgrass, wading birds and alligators
miami|Wynwood Walls|FL|25.8011|-80.1994|Museums;Photography|2|12|Wynwood Walls|Open-air street art
orlando|Walt Disney World|FL|28.3852|-81.5639|Entertainment|10|150|Walt Disney World|A full theme park day
orlando|Kennedy Space Center|FL|28.5729|-80.6490|Museums;Historical landmarks|6|75|Kennedy Space Center|Rockets and the Atlantis orbiter
chicago|Architecture river cruise|IL|41.8881|-87.6251|Architecture;Sightseeing|1.5|50|Chicago River|The skyline's story from the water
chicago|Art Institute of Chicago|IL|41.8796|-87.6237|Museums|3|32|Art Institute of Chicago|From Seurat to American Gothic
chicago|Millennium Park & lakefront|IL|41.8826|-87.6226|Sightseeing;Architecture|2|0|Millennium Park|Cloud Gate and lakeside paths
chicago|Wrigley Field|IL|41.9484|-87.6553|Entertainment;Historical landmarks|3|45|Wrigley Field|Century-old ballpark
seattle|Pike Place Market|WA|47.6097|-122.3422|Food;Shopping|2.5|0|Pike Place Market|Fishmongers, growers and craft stalls
seattle|Mount Rainier National Park|WA|46.7860|-121.7356|National parks;Mountains;Adventure|9|30|Mount Rainier National Park|Wildflower meadows under a glaciated volcano
seattle|Chihuly Garden and Glass|WA|47.6205|-122.3505|Museums|2|35|Chihuly Garden and Glass|Blown-glass installations beside the Space Needle
boston|Freedom Trail|MA|42.3554|-71.0655|Historical landmarks;Sightseeing|3.5|0|Freedom Trail|Red-brick line through revolutionary sites
boston|Museum of Fine Arts|MA|42.3394|-71.0940|Museums|3|30|Museum of Fine Arts, Boston|Encyclopedic art collection
boston|Fenway Park|MA|42.3467|-71.0972|Entertainment;Historical landmarks|2|25|Fenway Park|The oldest ballpark in the majors
washington-dc|National Mall & Lincoln Memorial|DC|38.8893|-77.0502|Historical landmarks;Architecture|3|0|National Mall|Monuments along two miles of lawn
washington-dc|Smithsonian Natural History Museum|DC|38.8913|-77.0261|Museums|3|0|National Museum of Natural History|Dinosaurs to the Hope Diamond
washington-dc|National Museum of African American History|DC|38.8911|-77.0327|Museums;Historical landmarks|3.5|0|National Museum of African American History and Culture|Essential, moving national history
washington-dc|U.S. Capitol & Library of Congress|DC|38.8899|-77.0091|Architecture;Historical landmarks|3|0|United States Capitol|Domes, mosaics and the Great Hall
new-orleans|French Quarter walk|LA|29.9584|-90.0644|Historical landmarks;Architecture|3|0|French Quarter|Creole townhouses and courtyards
new-orleans|National WWII Museum|LA|29.9430|-90.0709|Museums|4|32|The National WWII Museum|Immersive war history
new-orleans|Frenchmen Street music|LA|29.9638|-90.0578|Entertainment;Cultural experiences|2.5|20|Frenchmen Street|Club-to-club live jazz
nashville|Country Music Hall of Fame|TN|36.1583|-86.7761|Museums;Cultural experiences|2.5|30|Country Music Hall of Fame and Museum|Instruments and stories
nashville|Ryman Auditorium|TN|36.1612|-86.7785|Historical landmarks;Entertainment|2|30|Ryman Auditorium|The mother church of country music
knoxville|Great Smoky Mountains|TN|35.6532|-83.5070|National parks;Mountains;Adventure;Natural wonders|8|5|Great Smoky Mountains National Park|Misty ridges and old homesteads
austin|Barton Springs Pool|TX|30.2640|-97.7713|Natural wonders;Adventure|2.5|9|Barton Springs Pool|Spring-fed swimming in the city
austin|Texas State Capitol|TX|30.2747|-97.7404|Architecture;Historical landmarks|1.5|0|Texas State Capitol|Pink granite dome
austin|South Congress|TX|30.2489|-97.7501|Shopping;Food|2.5|0|South Congress|Vintage shops and patios
san-antonio|The Alamo & River Walk|TX|29.4260|-98.4861|Historical landmarks;Sightseeing|4|0|Alamo Mission|1836 battle site and leafy canal
san-antonio|San Antonio Missions|TX|29.3608|-98.4790|Historical landmarks;Architecture|4|0|San Antonio Missions National Historical Park|UNESCO-listed Spanish missions
houston|Space Center Houston|TX|29.5519|-95.0980|Museums|5|30|Space Center Houston|Mission control and spacecraft
honolulu|Waikīkī Beach|HI|21.2766|-157.8278|Beaches;Adventure|3|0|Waikiki|Gentle surf lessons
honolulu|Diamond Head hike|HI|21.2620|-157.8050|Natural wonders;Adventure;Mountains|2.5|5|Diamond Head, Hawaii|Crater-rim views
honolulu|Pearl Harbor National Memorial|HI|21.3649|-157.9499|Historical landmarks;Museums|4|1|Pearl Harbor National Memorial|Reflective WWII memorial; reserve ahead
anchorage|Kenai Fjords|AK|60.1000|-149.4420|National parks;Natural wonders;Adventure|10|200|Kenai Fjords National Park|Glacier and wildlife cruise from Seward
anchorage|Anchorage Museum|AK|61.2167|-149.8854|Museums;Cultural experiences|2.5|20|Anchorage Museum|Alaska Native art and northern science
phoenix|Desert Botanical Garden|AZ|33.4619|-111.9448|Natural wonders;Photography|2.5|30|Desert Botanical Garden|Sonoran plants in bloom
flagstaff|Grand Canyon South Rim|AZ|36.0544|-112.1401|National parks;Natural wonders;Photography|8|35|Grand Canyon|The view that resets your sense of scale
flagstaff|Sedona red rocks|AZ|34.8697|-111.7610|Natural wonders;Adventure;Photography|5|0|Sedona, Arizona|Trails among crimson buttes
denver|Rocky Mountain National Park|CO|40.3428|-105.6836|National parks;Mountains;Adventure|8|30|Rocky Mountain National Park|Trail Ridge Road and alpine lakes
denver|Red Rocks Park|CO|39.6654|-105.2057|Natural wonders;Entertainment|2.5|0|Red Rocks Amphitheatre|Natural sandstone amphitheatre
denver|Denver Art Museum|CO|39.7372|-104.9893|Museums;Architecture|2.5|22|Denver Art Museum|Strong Indigenous arts galleries
salt-lake-city|Temple Square & Capitol Hill|UT|40.7706|-111.8922|Architecture;Historical landmarks|2|0|Temple Square|Pioneer-era landmarks
moab|Arches National Park|UT|38.7331|-109.5925|National parks;Natural wonders;Photography|6|30|Arches National Park|Over two thousand natural stone arches
moab|Canyonlands Island in the Sky|UT|38.4590|-109.8210|National parks;Natural wonders;Adventure|5|30|Canyonlands National Park|Mesa-edge overlooks
portland-or|Columbia River Gorge|OR|45.5762|-122.1158|Natural wonders;Adventure|5|0|Columbia River Gorge|Waterfalls including Multnomah
portland-or|Powell's City of Books|OR|45.5231|-122.6813|Shopping;Cultural experiences|1.5|0|Powell's Books|A city block of books
atlanta|MLK Jr. National Historical Park|GA|33.7554|-84.3725|Historical landmarks;Museums|3|0|Martin Luther King Jr. National Historical Park|Birth home and Ebenezer Baptist Church
atlanta|Georgia Aquarium|GA|33.7634|-84.3951|Entertainment|3|50|Georgia Aquarium|Whale sharks indoors
savannah|Historic squares & Forsyth Park|GA|32.0676|-81.0959|Architecture;Historical landmarks;Photography|3|0|Forsyth Park|Fountains under live oaks
charleston|Fort Sumter|SC|32.7523|-79.8747|Historical landmarks|3|37|Fort Sumter|Ferry to where the Civil War began
charleston|International African American Museum|SC|32.7910|-79.9260|Museums;Historical landmarks|2.5|20|International African American Museum|History at Gadsden's Wharf
philadelphia|Independence Hall & Liberty Bell|PA|39.9489|-75.1500|Historical landmarks|3|1|Independence Hall|Founding documents were debated here
philadelphia|Philadelphia Museum of Art|PA|39.9656|-75.1810|Museums;Architecture|3|30|Philadelphia Museum of Art|Great collection and famous steps
santa-fe|Santa Fe Plaza & Canyon Road|NM|35.6870|-105.9378|Architecture;Cultural experiences;Shopping|3|0|Santa Fe Plaza|Adobe lanes and galleries
santa-fe|Bandelier National Monument|NM|35.7786|-106.2708|Historical landmarks;Adventure|5|25|Bandelier National Monument|Ancestral Pueblo cliff dwellings
jackson-wy|Grand Teton National Park|WY|43.7904|-110.6818|National parks;Mountains;Natural wonders;Photography|7|35|Grand Teton National Park|Jagged peaks over mirror lakes
jackson-wy|Yellowstone's Old Faithful|WY|44.4605|-110.8281|National parks;Natural wonders;Adventure|10|35|Old Faithful|Geysers, hot springs and bison
rapid-city|Mount Rushmore|SD|43.8791|-103.4591|Historical landmarks|3|10|Mount Rushmore|Granite portraits in the sacred Black Hills
rapid-city|Badlands National Park|SD|43.8554|-102.3397|National parks;Natural wonders|5|30|Badlands National Park|Banded buttes and prairie dogs
kalispell|Going-to-the-Sun Road|MT|48.6966|-113.7180|National parks;Mountains;Natural wonders|8|35|Going-to-the-Sun Road|One of America's great alpine drives
detroit|Detroit Institute of Arts|MI|42.3594|-83.0645|Museums|3|18|Detroit Institute of Arts|Rivera's industry murals
detroit|Motown Museum|MI|42.3643|-83.0885|Museums;Cultural experiences|2|20|Motown Museum|Studio A at Hitsville
minneapolis|Walker Sculpture Garden|MN|44.9700|-93.2890|Museums;Sightseeing|2|0|Minneapolis Sculpture Garden|Spoonbridge and contemporary art
st-louis|Gateway Arch National Park|MO|38.6247|-90.1848|National parks;Architecture|3|15|Gateway Arch|Ride to the top of the arch
louisville|Churchill Downs & Derby Museum|KY|38.2029|-85.7702|Historical landmarks;Museums|3|20|Churchill Downs|Home of the Kentucky Derby
portland-me|Portland Head Light|ME|43.6231|-70.2079|Historical landmarks;Photography|2|0|Portland Head Light|Classic rocky-coast lighthouse
portland-me|Acadia National Park|ME|44.3386|-68.2733|National parks;Natural wonders;Beaches;Adventure|9|35|Acadia National Park|Granite summits meeting the Atlantic
burlington|Lake Champlain waterfront|VT|44.4759|-73.2212|Natural wonders;Sightseeing|2.5|0|Lake Champlain|Sunset over the Adirondacks
new-york|American Museum of Natural History|NY|40.7813|-73.9740|Museums|3.5|28|American Museum of Natural History|Dinosaurs, gems and the planetarium
new-york|9/11 Memorial & Museum|NY|40.7115|-74.0134|Historical landmarks;Museums|3|33|National September 11 Memorial & Museum|Memorial pools and a sobering museum
new-york|Greenwich Village food crawl|NY|40.7336|-74.0027|Food;Cultural experiences|3|0|Greenwich Village|Pizza, pastries and old coffee houses
new-york|Grand Central & Midtown landmarks|NY|40.7527|-73.9772|Architecture;Sightseeing|2.5|0|Grand Central Terminal|Beaux-Arts concourse and Art Deco towers
new-york|The Cloisters|NY|40.8649|-73.9317|Museums;Architecture|3|30|The Cloisters|Medieval art above the Hudson
new-york|SoHo shopping & galleries|NY|40.7233|-74.0030|Shopping;Architecture|3|0|SoHo, Manhattan|Cast-iron blocks and boutiques
boston|Boston Public Garden & Beacon Hill|MA|42.3541|-71.0704|Architecture;Sightseeing|2.5|0|Public Garden (Boston)|Swan boats and gas-lit lanes
boston|Harvard Yard & Cambridge|MA|42.3744|-71.1169|Architecture;Cultural experiences|3|0|Harvard Yard|Historic campus and bookshops
boston|Isabella Stewart Gardner Museum|MA|42.3382|-71.0991|Museums;Architecture|2.5|22|Isabella Stewart Gardner Museum|A Venetian palazzo full of art
boston|North End food walk|MA|42.3647|-71.0542|Food;Cultural experiences|2.5|0|North End, Boston|Italian bakeries on narrow streets
washington-dc|National Gallery of Art|DC|38.8913|-77.0199|Museums;Architecture|3|0|National Gallery of Art|Masterworks, free every day
washington-dc|Georgetown & C&O Canal|DC|38.9048|-77.0628|Shopping;Food;Architecture|3|0|Georgetown (Washington, D.C.)|Federal row houses and canal towpath
washington-dc|Arlington National Cemetery|DC|38.8783|-77.0687|Historical landmarks|2.5|0|Arlington National Cemetery|Changing of the guard
buffalo|Maid of the Mist boat ride|NY|43.0862|-79.0683|Adventure;Sightseeing|2.5|30|Maid of the Mist|Into the spray below the falls (seasonal)
buffalo|Buffalo AKG Art Museum|NY|42.9326|-78.8757|Museums;Architecture|3|18|Buffalo AKG Art Museum|Modern and contemporary art
buffalo|Old Fort Niagara|NY|43.2628|-79.0632|Historical landmarks|3|18|Fort Niagara|Three centuries of frontier history
chicago|Field Museum|IL|41.8663|-87.6170|Museums|3|30|Field Museum of Natural History|Sue the T. rex
chicago|Frank Lloyd Wright's Robie House|IL|41.7898|-87.5958|Architecture|2|20|Robie House|Prairie School masterpiece
los-angeles|LACMA & La Brea Tar Pits|CA|34.0639|-118.3592|Museums|3.5|25|La Brea Tar Pits|Art beside Ice Age fossils
los-angeles|Venice Beach & Canals|CA|33.9850|-118.4695|Beaches;Sightseeing|3|0|Venice Beach|Boardwalk theatre and quiet canals
san-francisco|Golden Gate Park|CA|37.7694|-122.4862|Natural wonders;Museums|4|0|Golden Gate Park|Gardens, museums and bison
san-francisco|Chinatown & North Beach|CA|37.7973|-122.4075|Food;Cultural experiences|3|0|Chinatown, San Francisco|Temples, bakeries and cafés
seattle|Discovery Park|WA|47.6573|-122.4056|Natural wonders;Beaches|3|0|Discovery Park (Seattle)|Bluffs and a lighthouse
seattle|Museum of Pop Culture|WA|47.6215|-122.3481|Museums;Entertainment|2.5|35|Museum of Pop Culture|Music and sci-fi in a Gehry shell
new-orleans|Garden District & Magazine Street|LA|29.9288|-90.0840|Architecture;Shopping|3|0|Garden District, New Orleans|Mansions under oaks
miami|Little Havana|FL|25.7656|-80.2197|Food;Cultural experiences|2.5|0|Little Havana|Coffee windows and dominoes
las-vegas|Valley of Fire|NV|36.4420|-114.5130|Natural wonders;Photography|5|15|Valley of Fire State Park|Flame-red Aztec sandstone
"""
# Parks and landmarks for states not anchored by a city above: state|name|lat|lon|categories|hours|fee|wiki|description
EXTRA = """
AL|Edmund Pettus Bridge, Selma|32.4054|-87.0186|Historical landmarks|2|0|Edmund Pettus Bridge|Landmark of the 1965 voting rights marches
AL|U.S. Space & Rocket Center|34.7111|-86.6541|Museums|4|30|U.S. Space & Rocket Center|A Saturn V and space camp
AL|Gulf State Park|30.2555|-87.6431|Beaches;Adventure|4|0|Gulf State Park|White sand and dune trails
AR|Hot Springs National Park|34.5217|-93.0424|National parks;Historical landmarks|4|0|Hot Springs National Park|Historic Bathhouse Row
AR|Crystal Bridges Museum|36.3827|-94.2030|Museums;Architecture|3|0|Crystal Bridges Museum of American Art|American art in an Ozark ravine
AR|Buffalo National River|35.9856|-92.7580|Natural wonders;Adventure|6|0|Buffalo National River|Float beneath limestone bluffs
CT|Mystic Seaport Museum|41.3622|-71.9662|Museums;Historical landmarks|4|30|Mystic Seaport Museum|Tall ships and a maritime village
CT|Mark Twain House|41.7669|-72.7007|Museums;Architecture|2|25|Mark Twain House|Where Huckleberry Finn was written
DE|Cape Henlopen State Park|38.7896|-75.0938|Beaches;Adventure|4|10|Cape Henlopen State Park|Dunes and a WWII lookout tower
DE|Winterthur Museum & Gardens|39.8060|-75.6010|Museums;Architecture|3|25|Winterthur Museum, Garden and Library|Decorative arts estate
ID|Shoshone Falls|42.5953|-114.4009|Natural wonders;Photography|2|5|Shoshone Falls|A 212-foot Snake River cascade
ID|Craters of the Moon|43.4166|-113.5171|Natural wonders;Adventure|4|20|Craters of the Moon National Monument and Preserve|Lava fields and caves
ID|Sawtooth Mountains|44.0960|-114.9380|Mountains;Adventure|6|0|Sawtooth Range (Idaho)|Alpine lakes and dark skies
IN|Indiana Dunes National Park|41.6533|-87.0524|National parks;Beaches|5|25|Indiana Dunes National Park|Sand dunes on Lake Michigan
IN|Indianapolis Motor Speedway Museum|39.7950|-86.2347|Museums;Entertainment|3|20|Indianapolis Motor Speedway|Racing's Brickyard
IA|Field of Dreams|42.4977|-91.0565|Entertainment|2|0|Field of Dreams (Dyersville, Iowa)|The movie ballfield in the corn
IA|Effigy Mounds National Monument|43.0888|-91.1857|Historical landmarks;Adventure|3|0|Effigy Mounds National Monument|Sacred earthworks above the Mississippi
KS|Tallgrass Prairie National Preserve|38.4330|-96.5590|Natural wonders;Adventure|3|0|Tallgrass Prairie National Preserve|Bison and grass to the horizon
KS|Monument Rocks|38.7905|-100.7626|Natural wonders;Photography|2|0|Monument Rocks (Kansas)|Chalk spires on private ranchland
MD|Fort McHenry|39.2638|-76.5798|Historical landmarks|2.5|15|Fort McHenry|Birthplace of The Star-Spangled Banner
MD|Assateague Island|38.0868|-75.2048|Beaches;Natural wonders|5|25|Assateague Island|Wild horses on the beach
MS|Vicksburg National Military Park|32.3600|-90.8500|Historical landmarks|3.5|20|Vicksburg National Military Park|Pivotal Civil War siege
MS|Delta Blues Museum|34.1997|-90.5710|Museums;Cultural experiences|2|12|Delta Blues Museum|Clarksdale's musical heritage
NE|Chimney Rock|41.7039|-103.3480|Historical landmarks;Natural wonders|2|8|Chimney Rock National Historic Site|Oregon Trail beacon
NE|Henry Doorly Zoo|41.2260|-95.9283|Entertainment|5|30|Henry Doorly Zoo and Aquarium|Acclaimed Omaha zoo
NH|Mount Washington|44.2706|-71.3033|Mountains;Adventure;Natural wonders|5|45|Mount Washington|Cog railway or auto road summit
NH|Franconia Notch|44.1423|-71.6814|Natural wonders;Adventure|4|18|Franconia Notch|Flume gorge and ridge hikes
NJ|Cape May historic district|38.9351|-74.9060|Beaches;Architecture|5|0|Cape May, New Jersey|Victorian seaside
NJ|Thomas Edison National Historical Park|40.7846|-74.2330|Museums;Historical landmarks|3|15|Thomas Edison National Historical Park|The invention factory
NC|Blue Ridge Parkway at Asheville|35.5951|-82.5515|Mountains;Photography;Adventure|6|0|Blue Ridge Parkway|Overlook after overlook
NC|Wright Brothers Memorial|36.0143|-75.6679|Historical landmarks;Museums|2.5|10|Wright Brothers National Memorial|First flight site
NC|Cape Hatteras|35.2506|-75.5288|Beaches;Historical landmarks|5|10|Cape Hatteras Lighthouse|Outer Banks lighthouse
ND|Theodore Roosevelt National Park|46.9790|-103.5387|National parks;Natural wonders|5|30|Theodore Roosevelt National Park|Badlands, bison and wild horses
ND|North Dakota Heritage Center|46.8205|-100.7827|Museums|2.5|0|North Dakota Heritage Center|Plains nations to pioneers
OH|Rock & Roll Hall of Fame|41.5085|-81.6954|Museums;Cultural experiences|4|35|Rock and Roll Hall of Fame|Lakefront temple of rock
OH|Cuyahoga Valley National Park|41.2808|-81.5678|National parks;Adventure|4|0|Cuyahoga Valley National Park|Towpath and waterfalls
OH|Hocking Hills|39.4337|-82.5408|Natural wonders;Adventure|5|0|Hocking Hills State Park|Sandstone caves
OK|Oklahoma City National Memorial|35.4728|-97.5170|Historical landmarks;Museums|2.5|18|Oklahoma City National Memorial|A place of remembrance
OK|First Americans Museum|35.4477|-97.4930|Museums;Cultural experiences|3|20|First Americans Museum|39 tribal nations' own stories
OK|Wichita Mountains Refuge|34.7370|-98.7150|Mountains;Adventure|5|0|Wichita Mountains Wildlife Refuge|Granite peaks and longhorns
RI|Newport mansions & Cliff Walk|41.4698|-71.2985|Architecture;Historical landmarks|5|30|Cliff Walk|Gilded Age cottages by the sea
RI|Block Island|41.1720|-71.5578|Beaches;Adventure|6|0|Block Island|Bluffs and bike rides
VA|Shenandoah National Park|38.5328|-78.3500|National parks;Mountains;Adventure|7|30|Shenandoah National Park|Skyline Drive
VA|Colonial Williamsburg|37.2707|-76.7075|Historical landmarks;Museums|6|50|Colonial Williamsburg|Living 18th-century town
VA|Monticello|38.0086|-78.4532|Architecture;Historical landmarks|3|35|Monticello|Jefferson's house and the lives of the enslaved there
WV|New River Gorge|38.0700|-81.0830|National parks;Adventure|6|0|New River Gorge National Park and Preserve|Rafting and a soaring arch bridge
WV|Harpers Ferry|39.3250|-77.7380|Historical landmarks|4|20|Harpers Ferry, West Virginia|River town of John Brown's raid
WI|Taliesin|43.1414|-90.0703|Architecture|3|35|Taliesin (studio)|Frank Lloyd Wright's home
WI|Apostle Islands|46.9650|-90.6640|Natural wonders;Adventure|6|0|Apostle Islands National Lakeshore|Sea caves by kayak
WI|Devil's Dell, Devil's Lake|43.4184|-89.7310|Natural wonders;Adventure|4|16|Devil's Lake State Park (Wisconsin)|Quartzite bluffs
IL|Cahokia Mounds|38.6605|-90.0620|Historical landmarks|3|0|Cahokia|Great Mississippian city
"""
# city|restaurant|kind|meal|price_tier(1-4)|specialty   -- long-running institutions; verify before visiting
RESTAURANTS = """
new-york|Katz's Delicatessen|Deli|lunch|2|Pastrami on rye
new-york|Russ & Daughters|Cafe|breakfast|2|Bagels and smoked fish
new-york|Le Bernardin|Fine dining|dinner|4|Seafood tasting
new-york|Chelsea Market|Food market|lunch|2|Street food stalls
los-angeles|Grand Central Market|Food market|lunch|2|Tacos and more
los-angeles|Philippe The Original|Diner|lunch|1|French dip
los-angeles|Musso & Frank Grill|Classic|dinner|3|Old Hollywood steakhouse
san-francisco|Tartine Bakery|Cafe|breakfast|2|Morning buns
san-francisco|Swan Oyster Depot|Seafood counter|lunch|3|Oysters and crab
san-francisco|Zuni Café|Restaurant|dinner|3|Roast chicken
chicago|Lou Mitchell's|Diner|breakfast|2|Route 66 breakfasts
chicago|Al's #1 Italian Beef|Street food|lunch|1|Italian beef
chicago|Lou Malnati's|Pizzeria|dinner|2|Deep-dish pizza
new-orleans|Café du Monde|Cafe|breakfast|1|Beignets and chicory coffee
new-orleans|Dooky Chase's|Restaurant|lunch|3|Creole classics
new-orleans|Commander's Palace|Fine dining|dinner|4|Turtle soup
boston|Union Oyster House|Historic|dinner|3|Chowder and oysters
boston|Quincy Market|Food market|lunch|2|Lobster rolls
washington-dc|Ben's Chili Bowl|Diner|lunch|1|Half-smokes
washington-dc|Old Ebbitt Grill|Restaurant|dinner|3|Oyster bar
seattle|Piroshky Piroshky|Bakery|breakfast|1|Piroshky
seattle|The Walrus and the Carpenter|Oyster bar|dinner|3|Local oysters
miami|Versailles|Cuban|lunch|2|Cuban sandwich
miami|Joe's Stone Crab|Seafood|dinner|4|Stone crab (seasonal)
austin|Franklin Barbecue|Barbecue|lunch|2|Brisket (expect a line)
austin|Veracruz All Natural|Food truck|breakfast|1|Migas taco
nashville|Prince's Hot Chicken|Casual|dinner|1|The original hot chicken
nashville|Loveless Cafe|Cafe|breakfast|2|Biscuits
las-vegas|Lotus of Siam|Thai|dinner|3|Northern Thai
philadelphia|Reading Terminal Market|Food market|lunch|2|Amish bakery and roast pork
honolulu|Helena's Hawaiian Food|Local|lunch|2|Kalua pig and pipikaula
honolulu|Leonard's Bakery|Bakery|breakfast|1|Malasadas
san-antonio|Mi Tierra|Cafe|dinner|2|Tex-Mex
atlanta|Mary Mac's Tea Room|Southern|dinner|2|Fried chicken
charleston|Bertha's Kitchen|Soul food|lunch|1|Lima beans and fried chicken
savannah|Mrs. Wilkes' Dining Room|Southern|lunch|2|Family-style lunch
denver|Snooze|Cafe|breakfast|2|Pancakes
"""
# Editorial city guides. keys: neighbourhoods, gems, shopping, nightlife, rooftops, transit, daytrips
def g(n, h, s, ni, r, t, d): return dict(neighbourhoods=n, hidden_gems=h, shopping=s, nightlife=ni, rooftops=r, transit=t, day_trips=d)
GUIDES = {
 "new-york": g(["Greenwich Village","Harlem","Williamsburg","Lower East Side"],["The Morgan Library","Roosevelt Island tram","Green-Wood Cemetery"],["SoHo","Fifth Avenue"],["Village jazz clubs","Lower East Side bars"],["230 Fifth","Westlight"],"Subway and buses run 24 hours; tap to pay.",["Hudson Valley","Coney Island"]),
 "los-angeles": g(["Silver Lake","Venice","Koreatown","Arts District"],["The Last Bookstore","El Matador Beach","Museum of Jurassic Technology"],["Abbot Kinney","Melrose Avenue"],["Sunset Strip music venues","Koreatown karaoke"],["Perch","Mama Shelter rooftop"],"Metro rail covers key corridors; a car helps.",["Malibu","Santa Barbara"]),
 "san-francisco": g(["Mission","North Beach","Chinatown","Hayes Valley"],["Wave Organ","16th Avenue Tiled Steps","Lands End"],["Union Square","Haight Street"],["Mission bars","The Fillmore"],["Charmaine's","El Techo"],"Muni, BART and cable cars; hills are steep.",["Napa Valley","Monterey"]),
 "las-vegas": g(["The Strip","Fremont East","Arts District"],["Seven Magic Mountains","Pinball Hall of Fame"],["Forum Shops","Arts District vintage"],["Strip clubs and residencies (21+)","Fremont Street"],["Skyfall Lounge","Legacy Club"],"Deuce bus and Monorail on the Strip.",["Valley of Fire","Zion (long day)"]),
 "miami": g(["Little Havana","Wynwood","Coconut Grove"],["Vizcaya gardens","Venetian Pool"],["Lincoln Road","Design District"],["South Beach clubs (21+)","Calle Ocho salsa"],["Sugar","Juvia"],"Metromover is free downtown.",["Key Largo","Everglades"]),
 "chicago": g(["Wicker Park","Pilsen","Hyde Park","Lincoln Park"],["Garfield Park Conservatory","Robie House"],["Magnificent Mile","Milwaukee Avenue"],["Kingston Mines blues","Green Mill jazz"],["Cindy's","LondonHouse"],"CTA 'L' trains reach both airports.",["Indiana Dunes","Oak Park"]),
 "seattle": g(["Capitol Hill","Ballard","Fremont"],["Kubota Garden","Ballard Locks"],["Pike Place","Ballard Avenue"],["Capitol Hill bars","The Crocodile"],["The Nest","Frolik"],"Link light rail runs from the airport.",["Bainbridge Island","Snoqualmie Falls"]),
 "boston": g(["Beacon Hill","North End","South End","Cambridge"],["Mapparium","Isabella Stewart Gardner Museum"],["Newbury Street","SoWa Market"],["Allston venues","Seaport bars"],["Lookout Rooftop","ROOF at Envoy"],"The T; central Boston is very walkable.",["Salem","Concord"]),
 "washington-dc": g(["Georgetown","Shaw","Capitol Hill","Dupont Circle"],["Dumbarton Oaks","National Arboretum"],["Georgetown M Street","Eastern Market"],["U Street music","14th Street bars"],["POV","12 Stories"],"Metrorail is the easiest way around.",["Mount Vernon","Harpers Ferry"]),
 "new-orleans": g(["Marigny","Garden District","Tremé","Bywater"],["Backstreet Cultural Museum","City Park sculpture garden"],["Magazine Street","French Market"],["Frenchmen Street","Preservation Hall"],["Hot Tin","Alto"],"St. Charles streetcar is a ride in itself.",["Swamp tour","Whitney Plantation"]),
 "nashville": g(["East Nashville","The Gulch","12South"],["Bluebird Cafe","Parthenon"],["12South","Hillsboro Village"],["Lower Broadway honky-tonks","Station Inn"],["L.A. Jackson","White Limozeen"],"Car or rideshare; limited transit.",["Franklin","Lynchburg"]),
 "austin": g(["South Congress","East Austin","Rainey Street"],["Cathedral of Junk","Mayfield Park"],["South Congress","Second Street"],["Sixth Street (21+ bars)","Continental Club"],["P6","Azul Rooftop"],"CapMetro buses; rideshare common.",["Hill Country","San Antonio"]),
 "san-diego": g(["Gaslamp","North Park","Little Italy"],["Sunset Cliffs","Spruce Street Suspension Bridge"],["Seaport Village","North Park"],["Gaslamp Quarter","North Park breweries"],["Altitude Sky Lounge"],"Trolley serves downtown to the border.",["Julian","Coronado"]),
 "honolulu": g(["Waikīkī","Chinatown","Kaimukī"],["Lyon Arboretum","Shangri La museum"],["Ala Moana","Chinatown markets"],["Chinatown bars","Live Hawaiian music in Waikīkī"],["SKY Waikiki"],"TheBus covers Oʻahu.",["North Shore","Kailua"]),
}
def _rows(raw): return [l.split("|") for l in raw.strip().splitlines()]
