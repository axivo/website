/**
 * @fileoverview Components available to every MDX page.
 */
import Banner from './Banner.astro'
import Bleed from './Bleed.astro'
import Button from './Button.astro'
import Callout from './Callout.astro'
import Card from './Card.astro'
import CardGrid from './CardGrid.astro'
import Cards from './Cards.astro'
import Collapse from './Collapse.astro'
import File from './File.astro'
import FileTree from './FileTree.astro'
import Folder from './Folder.astro'
import H2 from './H2.astro'
import H3 from './H3.astro'
import Glyph from './Glyph.astro'
import Image from './Image.astro'
import LinkCard from './LinkCard.astro'
import Steps from './Steps.astro'
import Tab from './Tab.astro'
import Tabs from './Tabs.astro'
import Video from './Video.astro'
import Var from './Var.astro'

const components = {
  Bleed,
  Button,
  CardGrid,
  Cards: Object.assign(Cards, { Card: LinkCard }),
  Collapse,
  FeatureCard: Card,
  Hero: Banner,
  Callout,
  FileTree: Object.assign(FileTree, { File, Folder }),
  h2: H2,
  h3: H3,
  Icon: Glyph,
  Image,
  Steps,
  Tabs: Object.assign(Tabs, { Tab }),
  Var,
  Video
}

export { components }
