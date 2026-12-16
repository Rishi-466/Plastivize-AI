// Every factual claim in the app's written content points to one of these sources.
// Numbers quoted from them are checked in tests/content.test.ts against the values written here.
export interface Source { title: string; url: string }

export const SOURCES = {
  epaPackaging: { title: 'US EPA, Containers and Packaging: Product-Specific Data (2018 data)', url: 'https://www.epa.gov/facts-and-figures-about-materials-waste-and-recycling/containers-and-packaging-product-specific' },
  epaRecycle: { title: 'US EPA, How Do I Recycle Common Recyclables', url: 'https://www.epa.gov/recycle/how-do-i-recycle-common-recyclables' },
  warm: { title: 'US EPA, WARM v16 (Dec 2023), Containers, Packaging and Non-Durable Goods chapter, Exhibit 5-3', url: 'https://www.epa.gov/system/files/documents/2023-12/warm_containers_packaging_and_non-durable_goods_materials_v16_dec.pdf' },
  ibwa: { title: 'International Bottled Water Association, media release, 19 Oct 2015 (Beverage Marketing Corporation data)', url: 'https://bottledwater.org/nr/bottled-water-containers-use-more-recycled-pet-plastic-continue-to-reduce-environmental-footprint/' },
  eaBags: { title: 'Environment Agency (UK), Life cycle assessment of supermarket carrier bags, report SC030148 (2011)', url: 'https://assets.publishing.service.gov.uk/media/5a7bff74ed915d01ba1ca7c7/scho0711buan-e-e.pdf' },
  unepTakeaway: { title: 'UNEP / Life Cycle Initiative (2020), Single-use plastic take-away food packaging and its alternatives, Table 6', url: 'https://www.lifecycleinitiative.org/wp-content/uploads/2020/10/Take-Away-food-containers_REPORT_LR.pdf' },
  eurostat: { title: 'Eurostat, Packaging waste by waste management operations (env_waspac), plastic packaging, EU-27', url: 'https://ec.europa.eu/eurostat/databrowser/view/env_waspac/default/table?lang=en' },
  msuNoaa: { title: 'Mississippi State University Extension P3113 with NOAA (2017), Marine debris, Table 1', url: 'https://extension.msstate.edu/sites/default/files/publications/p3113.pdf' },
  wardReddy: { title: 'Ward & Reddy (2020), We need better data about the environmental persistence of plastic goods, PNAS 117:14618', url: 'https://doi.org/10.1073/pnas.2008009117' },
  oecdGpo: { title: 'OECD (2022), Global Plastics Outlook: Economic Drivers, Environmental Impacts and Policy Options', url: 'https://doi.org/10.1787/de747aef-en' },
  oecdData: { title: 'OECD Data Explorer, Plastic Waste: Estimations from 1990 to 2019 and Plastic Waste in 2019 (CC BY 4.0)', url: 'https://data-explorer.oecd.org/' },
  geyer: { title: 'Geyer, Jambeck & Law (2017), Production, use, and fate of all plastics ever made, Science Advances 3:e1700782', url: 'https://doi.org/10.1126/sciadv.1700782' },
  jambeck: { title: 'Jambeck et al. (2015), Plastic waste inputs from land into the ocean, Science 347:768', url: 'https://doi.org/10.1126/science.1260352' },
  meijer: { title: 'Meijer et al. (2021), More than 1000 rivers account for 80% of global riverine plastic emissions into the ocean, Science Advances 7:eaaz5803', url: 'https://doi.org/10.1126/sciadv.aaz5803' },
  noaaMicro: { title: 'NOAA National Ocean Service, What are microplastics?', url: 'https://oceanservice.noaa.gov/facts/microplastics.html' },
  owid: { title: 'Our World in Data, Plastic Pollution (CC BY 4.0)', url: 'https://ourworldindata.org/plastic-pollution' },
  yoshida: { title: 'Yoshida et al. (2016), A bacterium that degrades and assimilates poly(ethylene terephthalate), Science 351:1196', url: 'https://doi.org/10.1126/science.aad6359' },
  austin: { title: 'Austin et al. (2018), Characterization and engineering of a plastic-degrading aromatic polyesterase, PNAS 115:E4350', url: 'https://doi.org/10.1073/pnas.1718804115' },
  tournier: { title: 'Tournier et al. (2020), An engineered PET depolymerase to break down and recycle plastic bottles, Nature 580:216', url: 'https://doi.org/10.1038/s41586-020-2149-4' },
  unepInc: { title: 'UNEP, Intergovernmental Negotiating Committee on Plastic Pollution', url: 'https://www.unep.org/inc-plastic-pollution' },
  euSup: { title: 'Directive (EU) 2019/904 on the reduction of the impact of certain plastic products on the environment', url: 'https://eur-lex.europa.eu/eli/dir/2019/904/oj' },
  indiaPwm: { title: 'Press Information Bureau, Government of India, ban on identified single-use plastic items from 1 July 2022', url: 'https://pib.gov.in/PressReleasePage.aspx?PRID=1837518' },
  astmRic: { title: 'ASTM D7611, Standard Practice for Coding Plastic Manufactured Articles for Resin Identification', url: 'https://www.astm.org/d7611_d7611m-21.html' },
  apr: { title: 'Association of Plastic Recyclers, design and recycling guidance', url: 'https://plasticsrecycling.org/' },
  oceanConservancy: { title: 'Ocean Conservancy, International Coastal Cleanup', url: 'https://oceanconservancy.org/trash-free-seas/international-coastal-cleanup/' },
  plasticFreeJuly: { title: 'Plastic Free July Foundation', url: 'https://www.plasticfreejuly.org/' },
  oprl: { title: 'On-Pack Recycling Label (OPRL), UK', url: 'https://www.oprl.org.uk/' },
  verpackungsregister: { title: 'Zentrale Stelle Verpackungsregister (Germany), packaging and the yellow bag', url: 'https://www.verpackungsregister.org/' },
  europeanBioplastics: { title: 'European Bioplastics, Bioplastics facts and figures', url: 'https://www.european-bioplastics.org/' },
  natureworks: { title: 'NatureWorks (Ingeo PLA)', url: 'https://www.natureworksllc.com/' },
  totalCorbion: { title: 'TotalEnergies Corbion (Luminy PLA)', url: 'https://www.totalenergies-corbion.com/' },
  novamont: { title: 'Novamont (Mater-Bi)', url: 'https://www.novamont.com/' },
  braskem: { title: 'Braskem (I\'m green bio-based polyethylene)', url: 'https://www.braskem.com/' },
  avantium: { title: 'Avantium (PEF)', url: 'https://www.avantium.com/' },
  notpla: { title: 'Notpla (seaweed packaging)', url: 'https://www.notpla.com/' },
  ecovative: { title: 'Ecovative (mycelium packaging)', url: 'https://www.ecovative.com/' },
} satisfies Record<string, Source>;

export type SourceKey = keyof typeof SOURCES;
