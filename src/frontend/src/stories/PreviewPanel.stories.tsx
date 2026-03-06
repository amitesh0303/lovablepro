import type { Meta, StoryObj } from "@storybook/react";
import { PreviewPanel } from "../components/PreviewPanel";

const meta: Meta<typeof PreviewPanel> = {
  title: "Components/PreviewPanel",
  component: PreviewPanel,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof PreviewPanel>;

export const Empty: Story = {
  args: {
    url: null,
    isLoading: false,
  },
};

export const Loading: Story = {
  args: {
    url: null,
    isLoading: true,
  },
};

export const WithUrl: Story = {
  args: {
    url: "https://example.com",
    isLoading: false,
  },
};
