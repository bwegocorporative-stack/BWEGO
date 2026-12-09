import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";

const navigation = [
  {
    name: "viagens",
    title: "Viagens",
    icon: "car-outline",
    activeIcon: "car",
    route: "/tabs_motoristas/viagens",
  },
  {
    name: "carteira",
    title: "Carteira",
    icon: "wallet-outline",
    activeIcon: "wallet",
    route: "/tabs_motoristas/carteira",
  },
  {
    name: "perfil",
    title: "Perfil",
    icon: "person-outline",
    activeIcon: "person",
    route: "/tabs_motoristas/perfil",
  },
];

function DriverTabBar({ state }) {
  const router = useRouter();

  return (
    <View style={styles.bottomNavigation}>
      {navigation.map((item, index) => {
        const active = state.index === index;

        return (
          <TouchableOpacity
            key={item.name}
            style={styles.navItem}
            activeOpacity={0.8}
            onPress={() => router.navigate(item.route)}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            accessibilityState={{ selected: active }}
          >
            <View
              style={[styles.navIconContainer, active && styles.navIconActive]}
            >
              <Ionicons
                name={active ? item.activeIcon : item.icon}
                size={22}
                color={active ? "#173B70" : "#8995A6"}
              />
            </View>
            <Text style={[styles.navText, active && styles.navTextActive]}>
              {item.title}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export default function MotoristaTabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <DriverTabBar {...props} />}
    >
      <Tabs.Screen name="viagens" options={{ title: "Viagens" }} />
      <Tabs.Screen name="carteira" options={{ title: "Carteira" }} />
      <Tabs.Screen name="perfil" options={{ title: "Perfil" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bottomNavigation: {
    height: 72,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#E9EDF4",
    paddingBottom: 3,
    elevation: 12,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  navIconContainer: {
    width: 37,
    height: 31,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10,
  },
  navIconActive: {
    backgroundColor: "#FFF3D0",
  },
  navText: {
    fontSize: 10,
    color: "#8993A2",
    fontWeight: "600",
  },
  navTextActive: {
    color: "#173B70",
    fontWeight: "900",
  },
});
