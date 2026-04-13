import { tabs } from "@/constants/data";
import { colors, components } from "@/constants/theme";
import { useAuth } from "@clerk/expo";
import clsx from "clsx";
import { Redirect, Tabs } from "expo-router";

import { Image, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const tabBar = components.tabBar;

const TabLayout = () => {
    const { isSignedIn, isLoaded } = useAuth();
    const insets = useSafeAreaInsets();

    if (!isLoaded) {
        return null;
    }

    if (!isSignedIn) {
        return <Redirect href={"/(auth)/sign-in"} />;
    }

    const TabIcon = ({ focused, icon }: TabIconProps) => {
        return (
            <View className="tabs-icon">
                <View className={clsx("tabs-pill", focused ? "tabs-active" : "")}>
                    <Image
                        source={icon}
                        className="tabs-glyph"
                    />
                </View>
            </View>
        );
    };

    return (
        <Tabs screenOptions={{
            headerShown: false,
            tabBarShowLabel: false,
            tabBarStyle: {
                bottom: Math.max(insets.bottom, 20),
                position: "absolute",
                left: 20,
                right: 20,
                backgroundColor: colors.primary,
                borderTopWidth: 0,
                elevation: 0,
                height: tabBar.height,
                borderRadius: tabBar.radius,
                marginHorizontal: tabBar.horizontalInset,
                paddingVertical: tabBar.itemPaddingVertical,
            },
            tabBarItemStyle: {
                paddingVertical: tabBar.height / 2 - tabBar.iconFrame / 1.6,
            },
            tabBarIconStyle: {
                width: tabBar.iconFrame,
                height: tabBar.iconFrame,
                alignItems: "center",
                justifyContent: "center",
            }
        }}>
            {tabs.map((tab) => (
                <Tabs.Screen
                    key={tab.name}
                    name={tab.name}
                    options={{
                        title: tab.title,
                        tabBarIcon: ({ focused }) => (
                            <TabIcon focused={focused} icon={tab.icon} />
                        ),
                    }}
                />
            ))}
            <Tabs.Screen name="subscriptions/[id]" options={{ href: null }} />
        </Tabs>
    );
};

export default TabLayout;