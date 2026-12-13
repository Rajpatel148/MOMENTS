const mockConnect = jest.fn();

jest.mock("../../src/utils/prismaInstance", () => ({
  __esModule: true,
  default: { $connect: mockConnect },
}));

describe("database connection helper", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("connects to the database once and skips subsequent calls", async () => {
    mockConnect.mockResolvedValue(undefined);
    let connectToDB!: () => Promise<void>;
    jest.isolateModules(() => {
      ({ connectToDB } = require("../../src/utils/dbConnection"));
    });

    await connectToDB();
    await connectToDB();

    expect(mockConnect).toHaveBeenCalledTimes(1);
  });

  it("logs a connection error and exits when connecting fails", async () => {
    const error = new Error("connection refused");
    const log = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const exit = jest.spyOn(process, "exit").mockImplementation((() => undefined) as never);
    mockConnect.mockRejectedValue(error);
    let connectToDB!: () => Promise<void>;
    jest.isolateModules(() => {
      ({ connectToDB } = require("../../src/utils/dbConnection"));
    });

    await connectToDB();

    expect(log).toHaveBeenCalledWith("Error connecting to PostgreSQL:", error);
    expect(exit).toHaveBeenCalledWith(1);
    log.mockRestore();
    exit.mockRestore();
  });
});
