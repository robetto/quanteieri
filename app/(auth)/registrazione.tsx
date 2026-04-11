import { Link } from "expo-router";
import { Text, View } from "react-native";

export default function Registrazione() {
    return (
        <View className="flex-1 items-center justify-center bg-background">
            <Text className="text-xl font-bold text-success">
                Registrazione
                <Link href="/" className="bg-primary color-white p-5">Home</Link>
            </Text>
        </View>
    );
}