import { SideMenu } from "./SideMenu";

export type LayoutProps = {
  menuItems?: React.ReactNode[];
  children: React.ReactNode;
  scrollable?: boolean;
};

export function Layout({
  menuItems = [],
  children,
  scrollable = false,
}: LayoutProps) {
  return (
    <div
      className={`min-h-screen flex ${
        scrollable ? "lg:items-start" : "lg:items-center lg:overflow-hidden"
      } justify-center p-4`}
    >
      <div className="container mx-auto max-w-5xl">
        <SideMenu>{menuItems}</SideMenu>

        <div className="my-12 md:my-16 flex flex-col justify-around lg:flex-row gap-12 md:gap-16">
          {children}
        </div>
      </div>
    </div>
  );
}
