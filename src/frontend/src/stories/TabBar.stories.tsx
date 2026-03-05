import type { Meta, StoryObj } from "@storybook/react";
import { TabBar } from "../components/TabBar";
import { fn } from "@storybook/test";

const meta: Meta<typeof TabBar> = {
  title: "Components/TabBar",
  component: TabBar,
  parameters: {
    layout: "padded",
  },
  tags: ["autodocs"],
  args: {
    onChange: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof TabBar>;

export const OnPreview: Story = {
  args: {
    activeTab: "preview",
    hasPreview: true,
  },
};

export const OnTerminal: Story = {
  args: {
    activeTab: "terminal",
    hasPreview: true,
  },
};

export const OnCode: Story = {
  args: {
    activeTab: "code",
    hasPreview: false,
  },
};

export const NoPreviewYet: Story = {
  args: {
    activeTab: "preview",
    hasPreview: false,
  },
};
