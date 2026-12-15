function decodeSn1Date(serialNumber) {
    return decodeYearWeek(serialNumber.substring(6, 10));
}

// SN2: YY/M/DD após o 6º dígito
function decodeSn2Date(serialNumber) {
    return decodeYearMonthDay(serialNumber.substring(6, 11));
}

// SN3: YY/WW após o 4º dígito
function decodeSn3Date(serialNumber) {
    return decodeYearWeek(serialNumber.substring(4, 8));
}

// SN4: YY/WW após o 6º dígito
function decodeSn4Date(serialNumber) {
    return decodeYearWeek(serialNumber.substring(6, 10));
}

// SN5: YY/M/DD após o 7º dígito
function decodeSn5Date(serialNumber) {
    return decodeYearMonthDay(serialNumber.substring(7, 12));
}

// Decodificação de ano e semana ISO
function decodeYearWeek(dateCode) {
    if (!/^\d{4}$/.test(dateCode)) return null;

    const year = 2000 + Number(dateCode.substring(0, 2));
    const week = Number(dateCode.substring(2, 4));

    if (week < 1 || week > 53) return null;

    const january4 = new Date(Date.UTC(year, 0, 4));
    const dayOfWeek = january4.getUTCDay() || 7;

    const date = new Date(january4);

    date.setUTCDate(
        january4.getUTCDate() - dayOfWeek + 1 + (week - 1) * 7
    );

    // Confere se a semana realmente pertence ao ano informado
    const check = new Date(date);
    check.setUTCDate(check.getUTCDate() + 3);

    if (check.getUTCFullYear() !== year) return null;

    return date.toLocaleDateString("pt-BR", {
        timeZone: "UTC"
    });
}

// Decodificação de ano, mês e dia
function decodeYearMonthDay(dateCode) {
    if (!/^\d{2}[0-9ABC]\d{2}$/.test(dateCode)) return null;

    const year = 2000 + Number(dateCode.substring(0, 2));

    const monthMap = {
        "1": 1, "2": 2, "3": 3, "4": 4, "5": 5,
        "6": 6, "7": 7, "8": 8, "9": 9,
        "A": 10, "B": 11, "C": 12
    };

    const month = monthMap[dateCode.charAt(2)];
    const day = Number(dateCode.substring(3, 5));

    const date = new Date(Date.UTC(year, month - 1, day));

    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }

    return date.toLocaleDateString("pt-BR", {
        timeZone: "UTC"
    });
}