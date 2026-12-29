import type {CardStackProps} from "@/components/card-stack";

import {CardStack} from "@/components/card-stack";

export type CardStackFixtureProps = CardStackProps & {count?: number};

/** Cards A, B, C… of different heights. Each holds a link and an image, the two natively draggable things. */
export const CardStackFixture = ({count = 3, ...props}: CardStackFixtureProps) => (
  <CardStack aria-label="Offers" {...props}>
    <CardStack.Content>
      {["A", "B", "C", "D", "E"].slice(0, count).map((name, order) => (
        <CardStack.Item key={name} data-testid={name}>
          <div style={{background: "tomato", height: 200 - order * 40, width: 160}}>
            <img
              alt={`Card ${name}`}
              height={60}
              src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
              style={{display: "block"}}
              width={160}
            />
            <a href={`#${name}`} style={{display: "block"}}>
              Open {name}
            </a>
          </div>
        </CardStack.Item>
      ))}
    </CardStack.Content>
    <CardStack.Dots data-testid="dots" />
  </CardStack>
);
