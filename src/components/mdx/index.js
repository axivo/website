/**
 * @fileoverview Components available to every MDX page.
 */
import Bleed from './Bleed.astro'
import Button from './Button.astro'
import Callout from './Callout.astro'
import CardGrid from './CardGrid.astro'
import Cards from './Cards.astro'
import Collapse from './Collapse.astro'
import FeatureCard from './FeatureCard.astro'
import File from './File.astro'
import FileTree from './FileTree.astro'
import Folder from './Folder.astro'
import Glyph from './Glyph.astro'
import H2 from './H2.astro'
import H3 from './H3.astro'
import H4 from './H4.astro'
import Hero from './Hero.astro'
import Image from './Image.astro'
import LinkCard from './LinkCard.astro'
import Steps from './Steps.astro'
import Tab from './Tab.astro'
import Table from './Table.astro'
import Tabs from './Tabs.astro'
import Var from './Var.astro'
import Video from './Video.astro'

// The names on the left are what content writes. `Icon` there is an icon inside
// a heading, `Glyph.astro`; the `Icon.astro` of the folder above draws any icon.
const components = {
  Bleed,
  Button,
  CardGrid,
  Cards: Object.assign(Cards, { Card: LinkCard }),
  Collapse,
  FeatureCard,
  Hero,
  Callout,
  FileTree: Object.assign(FileTree, { File, Folder }),
  h2: H2,
  h3: H3,
  h4: H4,
  Icon: Glyph,
  Image,
  Steps,
  table: Table,
  Tabs: Object.assign(Tabs, { Tab }),
  Var,
  Video
}

export { components }
