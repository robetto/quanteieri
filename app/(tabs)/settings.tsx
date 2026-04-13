import { useClerk, useUser } from "@clerk/expo";
import { styled } from "nativewind";
import { Alert, Image, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView as RNSafeAreaView } from "react-native-safe-area-context";

const SafeAreaView = styled(RNSafeAreaView);

const Settings = () => {
    const { user } = useUser();
    const { signOut } = useClerk();

    const handleSignOut = () => {
        Alert.alert("Uscita", "Sei sicuro di voler uscire?", [
            { text: "Annulla", style: "cancel" },
            { text: "Esci", style: "destructive", onPress: () => signOut() },
        ]);
    };

    const email = user?.emailAddresses[0]?.emailAddress ?? "";
    const displayName = user?.firstName
        ? `${user.firstName}${user.lastName ? " " + user.lastName : ""}`
        : email.split("@")[0];

    return (
        <SafeAreaView className="flex-1 bg-background p-5">
            {/* Header */}
            <Text className="text-2xl font-sans-bold text-foreground mb-6">Impostazioni</Text>

            {/* Profile card */}
            <View className="bg-primary rounded-2xl p-5 mb-6 flex-row items-center gap-4">
                {user?.imageUrl ? (
                    <Image
                        source={{ uri: user.imageUrl }}
                        className="home-avatar"
                    />
                ) : (
                    <View className="w-14 h-14 rounded-full bg-accent items-center justify-center">
                        <Text className="text-foreground text-xl font-sans-bold">
                            {displayName.charAt(0).toUpperCase()}
                        </Text>
                    </View>
                )}
                <View className="flex-1">
                    <Text className="text-foreground text-lg font-sans-semibold">{displayName}</Text>
                    <Text className="text-foreground opacity-60 text-sm font-sans-medium">{email}</Text>
                </View>
            </View>

            {/* Logout button */}
            <TouchableOpacity
                onPress={handleSignOut}
                className="bg-destructive rounded-2xl p-4 items-center"
                activeOpacity={0.8}
            >
                <Text className="text-white font-sans-bold text-base">Esci dall'account</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
};

export default Settings;