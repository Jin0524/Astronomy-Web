// Real photographs of the eight planets, from Wikimedia Commons (NASA / ESA / JPL mission imagery).
// Each url is the 900px-wide Wikimedia thumbnail returned by the Commons API, not the original file.
// Source: https://commons.wikimedia.org/w/api.php (action=query&generator=search&gsrnamespace=6&iiurlwidth=900)
window.PLANET_GALLERY = {
  mercury: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Mercury_in_color_-_Prockter07_centered.jpg/960px-Mercury_in_color_-_Prockter07_centered.jpg",
      title: "Mercury in enhanced color (MESSENGER)",
      credit: "NASA / JHUAPL / Carnegie",
      page: "https://commons.wikimedia.org/wiki/File:Mercury_in_color_-_Prockter07_centered.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Mercury_in_true_color.jpg/960px-Mercury_in_true_color.jpg",
      title: "Mercury in true color (MESSENGER)",
      credit: "NASA / JHUAPL / Arizona State University",
      page: "https://commons.wikimedia.org/wiki/File:Mercury_in_true_color.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c9/Mozart_crater_on_Mercury_by_Messenger_EN0108830250M.jpg/960px-Mozart_crater_on_Mercury_by_Messenger_EN0108830250M.jpg",
      title: "Mozart crater on Mercury",
      credit: "NASA / JHUAPL / Carnegie",
      page: "https://commons.wikimedia.org/wiki/File:Mozart_crater_on_Mercury_by_Messenger_EN0108830250M.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Crater_Hokusai%2C_Mercury%2C_MESSENGER.jpg/960px-Crater_Hokusai%2C_Mercury%2C_MESSENGER.jpg",
      title: "Hokusai crater on Mercury (MESSENGER)",
      credit: "NASA / JHUAPL / Carnegie",
      page: "https://commons.wikimedia.org/wiki/File:Crater_Hokusai,_Mercury,_MESSENGER.jpg",
    },
  ],
  venus: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Venus_from_Mariner_10.jpg/960px-Venus_from_Mariner_10.jpg",
      title: "Venus from Mariner 10",
      credit: "NASA/JPL-Caltech",
      page: "https://commons.wikimedia.org/wiki/File:Venus_from_Mariner_10.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Venus_clouds_seen_by_Pioneer_Venus_Orbiter.png/960px-Venus_clouds_seen_by_Pioneer_Venus_Orbiter.png",
      title: "Venus clouds (Pioneer Venus Orbiter)",
      credit: "NASA / Pioneer Venus Orbiter",
      page: "https://commons.wikimedia.org/wiki/File:Venus_clouds_seen_by_Pioneer_Venus_Orbiter.png",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Venus_clouds_Galileo_Color_PIA00124.jpg/960px-Venus_clouds_Galileo_Color_PIA00124.jpg",
      title: "Venus cloud patterns (Galileo)",
      credit: "NASA/JPL",
      page: "https://commons.wikimedia.org/wiki/File:Venus_clouds_Galileo_Color_PIA00124.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Venus_-_August_24_2016.png/960px-Venus_-_August_24_2016.png",
      title: "Venus in ultraviolet (Akatsuki)",
      credit: "JAXA / Kevin M. Gill",
      page: "https://commons.wikimedia.org/wiki/File:Venus_-_August_24_2016.png",
    },
  ],
  earth: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/97/The_Earth_seen_from_Apollo_17.jpg/960px-The_Earth_seen_from_Apollo_17.jpg",
      title: "The Blue Marble from Apollo 17",
      credit: "NASA/Apollo 17 crew; taken by either Harrison Schmitt or Ron Evans",
      page: "https://commons.wikimedia.org/wiki/File:The_Earth_seen_from_Apollo_17.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4e/Blue_Marble_Eastern_Hemisphere.jpg/960px-Blue_Marble_Eastern_Hemisphere.jpg",
      title: "Blue Marble: Eastern Hemisphere",
      credit: "NASA images by Reto Stöckli, based on data from NASA and NOAA",
      page: "https://commons.wikimedia.org/wiki/File:Blue_Marble_Eastern_Hemisphere.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/61/Blue_Marble_Western_Hemisphere.jpg/960px-Blue_Marble_Western_Hemisphere.jpg",
      title: "Blue Marble: Western Hemisphere",
      credit: "NASA / Reto Stoeckli (NASA Earth Observatory)",
      page: "https://commons.wikimedia.org/wiki/File:Blue_Marble_Western_Hemisphere.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/North_America_from_low_orbiting_satellite_Suomi_NPP.jpg/960px-North_America_from_low_orbiting_satellite_Suomi_NPP.jpg",
      title: "North America from orbit (Suomi NPP)",
      credit: "NASA/NOAA/GSFC/Suomi NPP/VIIRS/Norman Kuring",
      page: "https://commons.wikimedia.org/wiki/File:North_America_from_low_orbiting_satellite_Suomi_NPP.jpg",
    },
  ],
  mars: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/11/PlanetMars-SyrtisMajor-VikingOrbiter-1980.jpg/960px-PlanetMars-SyrtisMajor-VikingOrbiter-1980.jpg",
      title: "Mars: Syrtis Major (Viking Orbiter)",
      credit: "NASA/USGS",
      page: "https://commons.wikimedia.org/wiki/File:PlanetMars-SyrtisMajor-VikingOrbiter-1980.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Schiaparelli_Hemisphere_Enhanced.jpg/960px-Schiaparelli_Hemisphere_Enhanced.jpg",
      title: "Mars: Schiaparelli Hemisphere",
      credit: "NASA/USGS",
      page: "https://commons.wikimedia.org/wiki/File:Schiaparelli_Hemisphere_Enhanced.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Mars_Valles_Marineris.jpeg/960px-Mars_Valles_Marineris.jpeg",
      title: "Mars: Valles Marineris (Viking mosaic)",
      credit: "NASA / USGS (see PIA04304 catalog page )",
      page: "https://commons.wikimedia.org/wiki/File:Mars_Valles_Marineris.jpeg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Mars_%E2%80%94_from_the_Viking_1_Orbiter_%2850962997006%29.jpg/960px-Mars_%E2%80%94_from_the_Viking_1_Orbiter_%2850962997006%29.jpg",
      title: "Mars from the Viking 1 Orbiter",
      credit: "NASA/JPL-Caltech / Steve Jurvetson",
      page: "https://commons.wikimedia.org/wiki/File:Mars_%E2%80%94_from_the_Viking_1_Orbiter_(50962997006).jpg",
    },
  ],
  jupiter: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/PIA21972_Jupiter_Blues.jpg/960px-PIA21972_Jupiter_Blues.jpg",
      title: "Jupiter's clouds (Juno)",
      credit: "NASA/JPL-Caltech/SwRI/MSSS/Gerald Eichstadt/Sean Doran",
      page: "https://commons.wikimedia.org/wiki/File:PIA21972_Jupiter_Blues.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/71/PIA22946-Jupiter-RedSpot-JunoSpacecraft-20190212.jpg/960px-PIA22946-Jupiter-RedSpot-JunoSpacecraft-20190212.jpg",
      title: "Jupiter's Great Red Spot (Juno)",
      credit: "NASA/JPL-Caltech/SwRI/MSSS/Kevin M. Gill",
      page: "https://commons.wikimedia.org/wiki/File:PIA22946-Jupiter-RedSpot-JunoSpacecraft-20190212.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5a/Jupiter_by_Cassini-Huygens.jpg/960px-Jupiter_by_Cassini-Huygens.jpg",
      title: "Jupiter in true color (Cassini)",
      credit: "NASA/JPL/University of Arizona",
      page: "https://commons.wikimedia.org/wiki/File:Jupiter_by_Cassini-Huygens.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e2/Jupiter_OPAL_2024.png/960px-Jupiter_OPAL_2024.png",
      title: "Jupiter from Hubble (OPAL 2024)",
      credit: "NASA/STSCI (S.T.A.R.S)",
      page: "https://commons.wikimedia.org/wiki/File:Jupiter_OPAL_2024.png",
    },
  ],
  saturn: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ca/Top_view_of_the_rings_of_Saturn_by_Cassini_-_October_10%2C_2013.jpg/960px-Top_view_of_the_rings_of_Saturn_by_Cassini_-_October_10%2C_2013.jpg",
      title: "Saturn's rings from above (Cassini)",
      credit: "NASA / JPL-Caltech / SSI / Cornell",
      page: "https://commons.wikimedia.org/wiki/File:Top_view_of_the_rings_of_Saturn_by_Cassini_-_October_10,_2013.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Crescent_Saturn_as_seen_from_Voyager_1.jpg/960px-Crescent_Saturn_as_seen_from_Voyager_1.jpg",
      title: "Crescent Saturn from Voyager 1",
      credit: "NASA",
      page: "https://commons.wikimedia.org/wiki/File:Crescent_Saturn_as_seen_from_Voyager_1.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Saturn_as_Seen_by_Cassini_%28opo0418g%29.jpg/960px-Saturn_as_Seen_by_Cassini_%28opo0418g%29.jpg",
      title: "Saturn and its ring shadow (Cassini)",
      credit: "NASA/JPL",
      page: "https://commons.wikimedia.org/wiki/File:Saturn_as_Seen_by_Cassini_(opo0418g).jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/Saturn_closeup.jpg/960px-Saturn_closeup.jpg",
      title: "Saturn from Cassini",
      credit: "NASA/JPL/Space Science Institute",
      page: "https://commons.wikimedia.org/wiki/File:Saturn_closeup.jpg",
    },
  ],
  uranus: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Uranus_rings_and_moons.jpg/960px-Uranus_rings_and_moons.jpg",
      title: "Uranus, its rings and moons (Hubble)",
      credit: "Erich Karkoschka (University of Arizona) and NASA/ESA",
      page: "https://commons.wikimedia.org/wiki/File:Uranus_rings_and_moons.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Uranus2.jpg/960px-Uranus2.jpg",
      title: "Uranus from Voyager 2",
      credit: "NASA/JPL-Caltech",
      page: "https://commons.wikimedia.org/wiki/File:Uranus2.jpg",
    },
    {
      url: "https://upload.wikimedia.org/wikipedia/commons/6/69/Uranus_Voyager2_color_calibrated.png",
      title: "Uranus in color (Voyager 2)",
      credit: "NASA/JPL-Caltech / Ardenau4",
      page: "https://commons.wikimedia.org/wiki/File:Uranus_Voyager2_color_calibrated.png",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fd/Uranus_Hubble.jpg/960px-Uranus_Hubble.jpg",
      title: "Uranus from Hubble",
      credit: "NASA/ESA and Erich Karkoschka, University of Arizona",
      page: "https://commons.wikimedia.org/wiki/File:Uranus_Hubble.jpg",
    },
  ],
  neptune: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Neptune_Full.jpg/960px-Neptune_Full.jpg",
      title: "Neptune full disk (Voyager 2)",
      credit: "NASA",
      page: "https://commons.wikimedia.org/wiki/File:Neptune_Full.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Neptune_Wide_Field_%28NIRCam%29.jpg/960px-Neptune_Wide_Field_%28NIRCam%29.jpg",
      title: "Neptune from the James Webb Space Telescope",
      credit: "NASA, ESA, CSA, STScI / Joseph DePasquale",
      page: "https://commons.wikimedia.org/wiki/File:Neptune_Wide_Field_(NIRCam).jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7c/Great_Dark_Spot_%28cropped%29.jpg/960px-Great_Dark_Spot_%28cropped%29.jpg",
      title: "Neptune's Great Dark Spot",
      credit: "NASA",
      page: "https://commons.wikimedia.org/wiki/File:Great_Dark_Spot_(cropped).jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6f/Neptune_ring_arcs.jpg/960px-Neptune_ring_arcs.jpg",
      title: "Neptune's ring arcs (Voyager 2)",
      credit: "NASA/Voyager 2 Team",
      page: "https://commons.wikimedia.org/wiki/File:Neptune_ring_arcs.jpg",
    },
  ],
  sun: [
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Sun_-_August_1%2C_2010.jpg/960px-Sun_-_August_1%2C_2010.jpg",
      title: "Sun in extreme ultraviolet (SDO/AIA)",
      credit: "NASA/SDO/AIA",
      page: "https://commons.wikimedia.org/wiki/File:Sun_-_August_1,_2010.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b4/The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA%27s_Solar_Dynamics_Observatory_-_20100819.jpg/960px-The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA%27s_Solar_Dynamics_Observatory_-_20100819.jpg",
      title: "The Sun in extreme ultraviolet (SDO)",
      credit: "NASA/SDO (AIA)",
      page: "https://commons.wikimedia.org/wiki/File:The_Sun_by_the_Atmospheric_Imaging_Assembly_of_NASA's_Solar_Dynamics_Observatory_-_20100819.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e3/Magnificent_CME_Erupts_on_the_Sun_-_August_31.jpg/960px-Magnificent_CME_Erupts_on_the_Sun_-_August_31.jpg",
      title: "Coronal mass ejection (SDO)",
      credit: "NASA Goddard Space Flight Center",
      page: "https://commons.wikimedia.org/wiki/File:Magnificent_CME_Erupts_on_the_Sun_-_August_31.jpg",
    },
    {
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/81/Image_of_Sun_From_NASA%E2%80%99s_Solar_Dynamics_Observatory_%28PIA26681%29.jpg/960px-Image_of_Sun_From_NASA%E2%80%99s_Solar_Dynamics_Observatory_%28PIA26681%29.jpg",
      title: "The Sun from SDO (2025)",
      credit: "NASA/GSFC/Solar Dynamics Observatory",
      page: "https://commons.wikimedia.org/wiki/File:Image_of_Sun_From_NASA%E2%80%99s_Solar_Dynamics_Observatory_(PIA26681).jpg",
    },
  ],
};
